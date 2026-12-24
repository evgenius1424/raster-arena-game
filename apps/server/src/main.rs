#![forbid(unsafe_code)]
#![deny(rust_2018_idioms)]
#![deny(clippy::unwrap_used)]
#![deny(clippy::panic)]

use std::collections::HashMap;
use std::net::{IpAddr, SocketAddr};
use std::path::Path;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;

use axum::extract::{ConnectInfo, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use axum::routing::{get, post};
use axum::Router;
use bytes::Bytes;
use serde::{Deserialize, Serialize};
use tokio::sync::{mpsc, Mutex};
use tracing::{error, info, warn};
use webrtc::api::interceptor_registry::register_default_interceptors;
use webrtc::api::media_engine::MediaEngine;
use webrtc::api::setting_engine::SettingEngine;
use webrtc::api::APIBuilder;
use webrtc::data_channel::data_channel_message::DataChannelMessage;
use webrtc::data_channel::RTCDataChannel;
use webrtc::ice::mdns::MulticastDnsMode;
use webrtc::ice::network_type::NetworkType;
use webrtc::ice_transport::ice_credential_type::RTCIceCredentialType;
use webrtc::ice_transport::ice_server::RTCIceServer;
use webrtc::peer_connection::configuration::RTCConfiguration;
use webrtc::peer_connection::peer_connection_state::RTCPeerConnectionState;
use webrtc::peer_connection::sdp::session_description::RTCSessionDescription;
use webrtc::peer_connection::RTCPeerConnection;

mod constants;
mod room;
mod room_manager;

use binary_protocol::{
    decode_client_message, encode_join_rejected, encode_pong, encode_welcome, ClientMsg,
    PROTOCOL_VERSION,
};
use game_sim::GameMap;

use crate::constants::{
    CONTROL_QUEUE_PACKETS, DEFAULT_MAP_DIR, DEFAULT_MAP_NAME, DEFAULT_PORT, DEFAULT_ROOM_ID,
    GAME_QUEUE_PACKETS, MAX_UNSENT_BYTES, ROOM_COMMAND_CAPACITY,
};
use crate::room::{Links, PlayerCard, PlayerId, RoomConfig, RoomHandle};
use crate::room_manager::RoomManager;

const SETUP_FAILED: &str = "rtc setup failed";
const INVALID_OFFER: &str = "invalid offer sdp";
const OLD_PAGE: &str = "reload the page to update the game";

struct AppState {
    room_manager: Arc<RoomManager>,
    next_player_id: AtomicU64,
    map_dir: PathBuf,
    max_connections_per_ip: usize,
    max_message_bytes: usize,
    max_players_per_room: usize,
    ip_connections: tokio::sync::Mutex<HashMap<IpAddr, usize>>,
}

enum RtcCmd {
    Client(ClientMsg),
    Shutdown,
}

#[derive(Debug, Deserialize)]
struct RtcSignalIn {
    #[serde(rename = "type")]
    msg_type: String,
    sdp: Option<String>,
}

#[derive(Debug, Serialize)]
struct RtcSignalOut {
    #[serde(rename = "type")]
    msg_type: &'static str,
    #[serde(skip_serializing_if = "Option::is_none")]
    sdp: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    message: Option<String>,
}

#[tokio::main]
async fn main() -> std::io::Result<()> {
    tracing_subscriber::fmt::init();

    let map_dir = std::env::var("MAP_DIR")
        .map(PathBuf::from)
        .unwrap_or_else(|_| PathBuf::from(DEFAULT_MAP_DIR));

    let max_connections_per_ip: usize = std::env::var("MAX_CONNECTIONS_PER_IP")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(10);
    let max_rooms: usize = std::env::var("MAX_ROOMS")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(50);
    let max_players_per_room: usize = std::env::var("MAX_PLAYERS_PER_ROOM")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(8);
    let max_message_bytes: usize = std::env::var("MAX_MESSAGE_BYTES")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(65536);

    let state = Arc::new(AppState {
        room_manager: Arc::new(RoomManager::new(max_rooms, max_players_per_room)),
        next_player_id: AtomicU64::new(1),
        map_dir,
        max_connections_per_ip,
        max_message_bytes,
        max_players_per_room,
        ip_connections: tokio::sync::Mutex::new(HashMap::new()),
    });

    let app = Router::new()
        .route(
            "/rtc",
            post(rtc_post_handler).options(rtc_preflight_handler),
        )
        .route("/health", get(health_handler))
        .with_state(state);

    let port = std::env::var("PORT").unwrap_or_else(|_| DEFAULT_PORT.to_string());
    let addr = format!("0.0.0.0:{port}");
    info!("listening on {addr}");

    let listener = tokio::net::TcpListener::bind(&addr).await?;
    axum::serve(
        listener,
        app.into_make_service_with_connect_info::<SocketAddr>(),
    )
    .tcp_nodelay(true)
    .await
}

async fn rtc_post_handler(
    ConnectInfo(addr): ConnectInfo<SocketAddr>,
    State(state): State<Arc<AppState>>,
    headers: axum::http::HeaderMap,
    body: String,
) -> axum::response::Response {
    let client_ip = client_ip(addr.ip(), &headers);
    let reply = match parse_offer(&body) {
        Ok(sdp) => start_rtc_session(state, client_ip, sdp).await,
        Err(message) => Err(message),
    };
    match reply {
        Ok(sdp) => with_cors(StatusCode::OK, signal_answer(sdp)),
        Err(message) => with_cors(StatusCode::BAD_REQUEST, signal_error(&message)),
    }
}

async fn rtc_preflight_handler() -> axum::response::Response {
    (
        StatusCode::NO_CONTENT,
        [
            (axum::http::header::ACCESS_CONTROL_ALLOW_ORIGIN, "*"),
            (
                axum::http::header::ACCESS_CONTROL_ALLOW_METHODS,
                "POST, OPTIONS",
            ),
            (
                axum::http::header::ACCESS_CONTROL_ALLOW_HEADERS,
                "content-type",
            ),
            (axum::http::header::ACCESS_CONTROL_MAX_AGE, "86400"),
        ],
    )
        .into_response()
}

async fn health_handler(State(state): State<Arc<AppState>>) -> axum::response::Response {
    let body = serde_json::json!({
        "ok": true,
        "players": state.room_manager.current_players().await,
        "maxPlayers": state.max_players_per_room,
    });
    (
        [
            (axum::http::header::ACCESS_CONTROL_ALLOW_ORIGIN, "*"),
            (axum::http::header::CACHE_CONTROL, "no-store"),
        ],
        axum::Json(body),
    )
        .into_response()
}

fn client_ip(peer: IpAddr, headers: &axum::http::HeaderMap) -> IpAddr {
    if !peer.is_loopback() {
        return peer;
    }
    headers
        .get("x-forwarded-for")
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.split(',').next())
        .and_then(|v| v.trim().parse().ok())
        .unwrap_or(peer)
}

fn with_cors(status: StatusCode, body: String) -> axum::response::Response {
    (
        status,
        [
            (axum::http::header::ACCESS_CONTROL_ALLOW_ORIGIN, "*"),
            (axum::http::header::CACHE_CONTROL, "no-store"),
            (axum::http::header::CONTENT_TYPE, "application/json"),
        ],
        body,
    )
        .into_response()
}

fn signal_answer(sdp: String) -> String {
    serde_json::to_string(&RtcSignalOut {
        msg_type: "answer",
        sdp: Some(sdp),
        message: None,
    })
    .unwrap_or_else(|_| "{\"type\":\"error\",\"message\":\"failed to build answer\"}".to_string())
}

fn signal_error(message: &str) -> String {
    serde_json::to_string(&RtcSignalOut {
        msg_type: "error",
        sdp: None,
        message: Some(message.to_string()),
    })
    .unwrap_or_else(|_| "{\"type\":\"error\",\"message\":\"rtc signaling error\"}".to_string())
}

fn parse_offer(text: &str) -> Result<String, String> {
    let signal: RtcSignalIn =
        serde_json::from_str(text).map_err(|err| format!("invalid rtc signal: {err}"))?;
    match (signal.msg_type.as_str(), signal.sdp) {
        ("offer", Some(sdp)) => Ok(sdp),
        _ => Err("expected offer with sdp".to_string()),
    }
}

async fn start_rtc_session(
    state: Arc<AppState>,
    client_ip: IpAddr,
    offer_sdp: String,
) -> Result<String, String> {
    if !acquire_ip_slot(&state, client_ip).await {
        warn!(
            %client_ip,
            limit = state.max_connections_per_ip,
            "connection rejected: per-IP limit reached"
        );
        return Err("too many connections from this address".to_string());
    }
    match negotiate(Arc::clone(&state), offer_sdp).await {
        Ok((answer_sdp, session)) => {
            tokio::spawn(async move {
                session.run().await;
                release_ip_slot(&state, client_ip).await;
            });
            Ok(answer_sdp)
        }
        Err(message) => {
            release_ip_slot(&state, client_ip).await;
            Err(message)
        }
    }
}

async fn acquire_ip_slot(state: &AppState, client_ip: IpAddr) -> bool {
    let mut ip_conns = state.ip_connections.lock().await;
    let count = ip_conns.entry(client_ip).or_insert(0);
    if *count >= state.max_connections_per_ip {
        return false;
    }
    *count += 1;
    true
}

async fn release_ip_slot(state: &AppState, client_ip: IpAddr) {
    let mut ip_conns = state.ip_connections.lock().await;
    if let Some(count) = ip_conns.get_mut(&client_ip) {
        if *count <= 1 {
            ip_conns.remove(&client_ip);
        } else {
            *count -= 1;
        }
    }
}

struct RtcSession {
    player_id: PlayerId,
    peer_connection: Arc<RTCPeerConnection>,
    pc_closed_rx: mpsc::Receiver<()>,
    rtc_cmd_tx: mpsc::Sender<RtcCmd>,
    session_task: tokio::task::JoinHandle<()>,
}

impl RtcSession {
    async fn run(mut self) {
        let _ = self.pc_closed_rx.recv().await;
        let _ = self.rtc_cmd_tx.try_send(RtcCmd::Shutdown);
        if let Err(err) = self.session_task.await {
            error!(
                player_id = self.player_id.0,
                "rtc session task join error: {err}"
            );
        }
        let _ = self.peer_connection.close().await;
    }
}

async fn negotiate(
    state: Arc<AppState>,
    offer_sdp: String,
) -> Result<(String, RtcSession), String> {
    let mut media_engine = MediaEngine::default();
    if media_engine.register_default_codecs().is_err() {
        return Err(SETUP_FAILED.to_string());
    }
    let mut registry = webrtc::interceptor::registry::Registry::new();
    registry = match register_default_interceptors(registry, &mut media_engine) {
        Ok(v) => v,
        Err(_) => return Err(SETUP_FAILED.to_string()),
    };

    let mut setting_engine = SettingEngine::default();
    setting_engine.set_ice_multicast_dns_mode(MulticastDnsMode::Disabled);
    setting_engine.set_network_types(vec![NetworkType::Udp4]);

    let api = APIBuilder::new()
        .with_media_engine(media_engine)
        .with_interceptor_registry(registry)
        .with_setting_engine(setting_engine)
        .build();

    let mut ice_servers = vec![RTCIceServer {
        urls: vec!["stun:stun.l.google.com:19302".to_string()],
        ..Default::default()
    }];
    if let Some(turn_server) = load_turn_server() {
        ice_servers.push(turn_server);
    }
    let config = RTCConfiguration {
        ice_servers,
        ..Default::default()
    };

    let peer_connection = match api.new_peer_connection(config).await {
        Ok(pc) => Arc::new(pc),
        Err(_) => return Err(SETUP_FAILED.to_string()),
    };
    let (pc_closed_tx, pc_closed_rx) = mpsc::channel::<()>(1);

    let (control_tx, control_rx) = mpsc::channel::<Bytes>(CONTROL_QUEUE_PACKETS);
    let (game_tx, game_rx) = mpsc::channel::<Bytes>(GAME_QUEUE_PACKETS);
    let outbound = Arc::new(Mutex::new((Some(control_rx), Some(game_rx))));
    let links = Links {
        control: control_tx,
        game: game_tx,
    };
    let (rtc_cmd_tx, mut rtc_cmd_rx) = mpsc::channel::<RtcCmd>(ROOM_COMMAND_CAPACITY);

    let player_id = PlayerId(state.next_player_id.fetch_add(1, Ordering::Relaxed));
    let state_for_session = Arc::clone(&state);
    let session_task = tokio::spawn(async move {
        let mut current_room: Option<Arc<RoomHandle>> = None;
        let mut card = PlayerCard {
            username: format!("player{}", player_id.0),
            look: None,
            color: None,
        };

        while let Some(cmd) = rtc_cmd_rx.recv().await {
            match cmd {
                RtcCmd::Client(client_msg) => {
                    handle_client_msg(
                        &state_for_session,
                        &mut current_room,
                        &mut card,
                        player_id,
                        client_msg,
                        &links,
                    )
                    .await;
                }
                RtcCmd::Shutdown => break,
            }
        }

        if current_room.take().is_some() {
            state_for_session.room_manager.leave_player(player_id).await;
        }
    });

    peer_connection.on_peer_connection_state_change(Box::new(move |state| {
        let pc_closed_tx2 = pc_closed_tx.clone();
        Box::pin(async move {
            if matches!(
                state,
                RTCPeerConnectionState::Failed | RTCPeerConnectionState::Closed
            ) {
                let _ = pc_closed_tx2.try_send(());
            }
        })
    }));

    let max_message_bytes = state.max_message_bytes;
    let rtc_cmd_tx_for_dc = rtc_cmd_tx.clone();
    peer_connection.on_data_channel(Box::new(move |dc| {
        let label = dc.label().to_string();
        if label != "control" && label != "game" {
            return Box::pin(async {});
        }
        let outbound = Arc::clone(&outbound);
        let rtc_cmd_tx_for_msg = rtc_cmd_tx_for_dc.clone();

        Box::pin(async move {
            if label == "control" {
                let dc_for_open = Arc::clone(&dc);
                dc.on_open(Box::new(move || {
                    let dc_for_open2 = Arc::clone(&dc_for_open);
                    Box::pin(async move {
                        let _ = dc_for_open2
                            .send(&Bytes::from(encode_welcome(player_id.0)))
                            .await;
                    })
                }));
            }

            dc.on_message(Box::new(move |msg: DataChannelMessage| {
                let rtc_cmd_tx_for_msg2 = rtc_cmd_tx_for_msg.clone();
                Box::pin(async move {
                    if msg.is_string {
                        return;
                    }
                    if msg.data.len() > max_message_bytes {
                        return;
                    }
                    let Ok(client_msg) = decode_client_message(&msg.data) else {
                        return;
                    };
                    let _ = rtc_cmd_tx_for_msg2.try_send(RtcCmd::Client(client_msg));
                })
            }));

            let mut waiting = outbound.lock().await;
            let queue = if label == "control" {
                waiting.0.take()
            } else {
                waiting.1.take()
            };
            if let Some(queue) = queue {
                tokio::spawn(forward(dc, queue, label == "game"));
            }
        })
    }));

    let offer = match RTCSessionDescription::offer(offer_sdp) {
        Ok(v) => v,
        Err(_) => return Err(INVALID_OFFER.to_string()),
    };
    if peer_connection.set_remote_description(offer).await.is_err() {
        let _ = peer_connection.close().await;
        return Err(INVALID_OFFER.to_string());
    }
    let answer = match peer_connection.create_answer(None).await {
        Ok(v) => v,
        Err(_) => {
            let _ = peer_connection.close().await;
            return Err(SETUP_FAILED.to_string());
        }
    };
    if peer_connection.set_local_description(answer).await.is_err() {
        let _ = peer_connection.close().await;
        return Err(SETUP_FAILED.to_string());
    }

    let mut gather_complete = peer_connection.gathering_complete_promise().await;
    let _ = gather_complete.recv().await;

    let Some(local_desc) = peer_connection.local_description().await else {
        let _ = peer_connection.close().await;
        return Err(SETUP_FAILED.to_string());
    };

    Ok((
        local_desc.sdp,
        RtcSession {
            player_id,
            peer_connection,
            pc_closed_rx,
            rtc_cmd_tx,
            session_task,
        },
    ))
}

async fn forward(dc: Arc<RTCDataChannel>, mut queue: mpsc::Receiver<Bytes>, may_skip: bool) {
    while let Some(payload) = queue.recv().await {
        if may_skip && dc.buffered_amount().await > MAX_UNSENT_BYTES {
            continue;
        }
        if dc.send(&payload).await.is_err() {
            break;
        }
    }
}

async fn handle_client_msg(
    state: &Arc<AppState>,
    current_room: &mut Option<Arc<RoomHandle>>,
    card: &mut PlayerCard,
    player_id: PlayerId,
    msg: ClientMsg,
    links: &Links,
) {
    match msg {
        ClientMsg::JoinRoom {
            room_id,
            map,
            version,
        } => {
            let room_ref = room_id.unwrap_or_else(|| DEFAULT_ROOM_ID.to_string());
            let map_name = map.unwrap_or_else(|| DEFAULT_MAP_NAME.to_string());
            match join_room(state, player_id, card, links, version, &room_ref, &map_name).await {
                Ok(room) => *current_room = Some(room),
                Err(reason) => {
                    warn!(player_id = player_id.0, room_ref, reason, "join rejected");
                    let rejection = encode_join_rejected(&reason);
                    let _ = links.control.send(Bytes::from(rejection)).await;
                }
            }
        }
        ClientMsg::Ping { client_time_ms } => {
            let pong = encode_pong(client_time_ms);
            let _ = links.game.try_send(Bytes::from(pong));
        }
        ClientMsg::Inputs(_) => {
            if let Some(room) = current_room {
                room.deliver_or_drop(player_id, msg);
            }
        }
        ClientMsg::Hello { .. } | ClientMsg::MatchCmd(_) => {
            if let ClientMsg::Hello {
                username,
                look,
                color,
            } = &msg
            {
                if username.is_empty() {
                    return;
                }
                *card = PlayerCard {
                    username: username.clone(),
                    look: *look,
                    color: *color,
                };
            }
            if let Some(room) = current_room {
                room.deliver(player_id, msg).await;
            }
        }
    }
}

async fn join_room(
    state: &AppState,
    player_id: PlayerId,
    card: &PlayerCard,
    links: &Links,
    version: u8,
    room_ref: &str,
    map_name: &str,
) -> Result<Arc<RoomHandle>, String> {
    if version != PROTOCOL_VERSION {
        return Err(OLD_PAGE.to_string());
    }
    let map = load_map(&state.map_dir, map_name).ok_or("the server does not have this map")?;
    let config = RoomConfig {
        name: room_ref.to_string(),
        max_players: state.max_players_per_room,
        tick_rate: crate::constants::TICK_RATE_HZ,
    };
    let room = state
        .room_manager
        .get_or_create_room(config, map)
        .await
        .map_err(|err| err.to_string())?;
    state
        .room_manager
        .join_room(player_id, card.clone(), &room, links.clone())
        .await
        .map_err(|err| err.reason().to_string())?;
    Ok(room)
}

fn load_map(map_dir: &Path, map_name: &str) -> Option<GameMap> {
    match GameMap::load(map_dir, map_name) {
        Ok(map) => Some(map),
        Err(primary_err) => {
            error!("failed to load map '{map_name}': {primary_err}");
            None
        }
    }
}

fn load_turn_server() -> Option<RTCIceServer> {
    let turn_url = std::env::var("TURN_URL").ok()?;
    let username = std::env::var("TURN_USERNAME").unwrap_or_default();
    let credential = std::env::var("TURN_PASSWORD").unwrap_or_default();

    let mut server = RTCIceServer {
        urls: vec![turn_url],
        ..Default::default()
    };

    if !username.is_empty() || !credential.is_empty() {
        server.username = username;
        server.credential = credential;
        server.credential_type = RTCIceCredentialType::Password;
    }

    Some(server)
}
