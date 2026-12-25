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
use std::time::{Duration, Instant};

use axum::extract::{ConnectInfo, DefaultBodyLimit, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use axum::routing::{get, post};
use axum::serve::ListenerExt;
use axum::Router;
use bytes::{Bytes, BytesMut};
use rtc::ice::mdns::MulticastDnsMode;
use serde::{Deserialize, Serialize};
use tokio::sync::{mpsc, Mutex, Notify};
use tracing::{error, info, warn};
use webrtc::data_channel::{DataChannel, DataChannelEvent, RTCDataChannelMessage};
use webrtc::peer_connection::{
    PeerConnection, PeerConnectionBuilder, PeerConnectionEventHandler, RTCConfigurationBuilder,
    RTCIceGatheringState, RTCIceServer, RTCPeerConnectionState, RTCSessionDescription,
    SettingEngineBuilder,
};

mod constants;
mod room;
mod room_manager;

use binary_protocol::{
    decode_client_message, encode_join_rejected, encode_pong, encode_welcome, version_mismatch,
    ClientMsg, PROTOCOL_VERSION,
};
use game_sim::GameMap;

use crate::constants::{
    CONTROL_QUEUE_PACKETS, DEFAULT_MAP_DIR, DEFAULT_MAP_NAME, DEFAULT_PORT, DEFAULT_ROOM_ID,
    GAME_QUEUE_PACKETS, MAX_MESSAGES_PER_SECOND, MAX_MESSAGE_BYTES, MAX_OFFER_BYTES,
    MAX_OFFER_CANDIDATES, MAX_UNSENT_BYTES, ROOM_COMMAND_CAPACITY,
};
use crate::room::{Links, PlayerCard, PlayerId, RoomConfig, RoomHandle};
use crate::room_manager::RoomManager;

const SETUP_FAILED: &str = "rtc setup failed";
const GATHER_TIMEOUT: Duration = Duration::from_secs(5);
const INVALID_OFFER: &str = "invalid offer sdp";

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
        .unwrap_or(40);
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
        .unwrap_or(MAX_MESSAGE_BYTES);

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
            post(rtc_post_handler)
                .options(rtc_preflight_handler)
                .layer(DefaultBodyLimit::max(MAX_OFFER_BYTES)),
        )
        .route("/health", get(health_handler))
        .with_state(state);

    let port = std::env::var("PORT").unwrap_or_else(|_| DEFAULT_PORT.to_string());
    let addr = format!("0.0.0.0:{port}");
    info!("listening on {addr}");

    let listener = tokio::net::TcpListener::bind(&addr)
        .await?
        .tap_io(|stream| drop(stream.set_nodelay(true)));
    axum::serve(
        listener,
        app.into_make_service_with_connect_info::<SocketAddr>(),
    )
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
        // A task of its own, because a page that closes while connecting cancels this handler.
        Ok(sdp) => tokio::spawn(start_rtc_session(state, client_ip, sdp))
            .await
            .unwrap_or_else(|_| Err(SETUP_FAILED.to_string())),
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
        "protocol": PROTOCOL_VERSION,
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
        .get_all("x-forwarded-for")
        .iter()
        .next_back()
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.rsplit(',').next())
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
        ("offer", Some(sdp)) if sdp.matches("a=candidate").count() > MAX_OFFER_CANDIDATES => {
            Err("too many candidates in the offer".to_string())
        }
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
    peer_connection: Arc<dyn PeerConnection>,
    peer: Arc<Peer>,
    rtc_cmd_tx: mpsc::Sender<RtcCmd>,
    session_task: tokio::task::JoinHandle<()>,
}

impl RtcSession {
    async fn run(self) {
        self.peer.closed.notified().await;
        let _ = self.peer_connection.close().await;
        let _ = self.rtc_cmd_tx.send(RtcCmd::Shutdown).await;
        if let Err(err) = self.session_task.await {
            error!(
                player_id = self.player_id.0,
                "rtc session task join error: {err}"
            );
        }
    }
}

struct Peer {
    player_id: PlayerId,
    max_message_bytes: usize,
    rtc_cmd_tx: mpsc::Sender<RtcCmd>,
    control_rx: Mutex<Option<mpsc::Receiver<Bytes>>>,
    game_rx: Mutex<Option<mpsc::Receiver<Bytes>>>,
    gathered: Notify,
    closed: Arc<Notify>,
}

#[async_trait::async_trait]
impl PeerConnectionEventHandler for Peer {
    async fn on_ice_gathering_state_change(&self, state: RTCIceGatheringState) {
        if state == RTCIceGatheringState::Complete {
            self.gathered.notify_one();
        }
    }

    async fn on_connection_state_change(&self, state: RTCPeerConnectionState) {
        if matches!(
            state,
            RTCPeerConnectionState::Failed | RTCPeerConnectionState::Closed
        ) {
            self.closed.notify_one();
        }
    }

    async fn on_data_channel(&self, channel: Arc<dyn DataChannel>) {
        let label = channel.label().await.unwrap_or_default();
        let (waiting, greeting, may_skip) = match label.as_str() {
            "control" => (
                &self.control_rx,
                Some(encode_welcome(self.player_id.0)),
                false,
            ),
            "game" => (&self.game_rx, None, true),
            _ => return,
        };
        if let Some(outbound) = waiting.lock().await.take() {
            tokio::spawn(
                ChannelTask {
                    channel,
                    outbound,
                    greeting,
                    may_skip,
                    max_message_bytes: self.max_message_bytes,
                    allowance: Allowance::new(),
                    rtc_cmd_tx: self.rtc_cmd_tx.clone(),
                    closed: Arc::clone(&self.closed),
                }
                .run(),
            );
        }
    }
}

struct ChannelTask {
    channel: Arc<dyn DataChannel>,
    outbound: mpsc::Receiver<Bytes>,
    greeting: Option<Vec<u8>>,
    may_skip: bool,
    max_message_bytes: usize,
    allowance: Allowance,
    rtc_cmd_tx: mpsc::Sender<RtcCmd>,
    closed: Arc<Notify>,
}

struct Allowance {
    left: u32,
    since: Instant,
}

impl Allowance {
    fn new() -> Self {
        Self {
            left: MAX_MESSAGES_PER_SECOND,
            since: Instant::now(),
        }
    }

    fn take(&mut self, now: Instant) -> bool {
        if now.duration_since(self.since) >= Duration::from_secs(1) {
            self.left = MAX_MESSAGES_PER_SECOND;
            self.since = now;
        }
        let allowed = self.left > 0;
        self.left = self.left.saturating_sub(1);
        allowed
    }
}

impl ChannelTask {
    async fn run(mut self) {
        loop {
            let alive = tokio::select! {
                event = self.channel.poll() => match event {
                    Some(DataChannelEvent::OnOpen) => match self.greeting.take() {
                        Some(greeting) => self.send(&greeting).await,
                        None => true,
                    },
                    Some(DataChannelEvent::OnMessage(message)) => {
                        self.receive(&message);
                        true
                    }
                    Some(DataChannelEvent::OnClose) | None => false,
                    Some(_) => true,
                },
                payload = self.outbound.recv() => match payload {
                    Some(payload) => self.send(&payload).await,
                    None => false,
                },
            };
            if !alive {
                break;
            }
        }
        self.closed.notify_one();
    }

    fn receive(&mut self, message: &RTCDataChannelMessage) {
        if !self.allowance.take(Instant::now()) {
            return;
        }
        if message.is_string || message.data.len() > self.max_message_bytes {
            return;
        }
        if let Ok(client_msg) = decode_client_message(&message.data) {
            let _ = self.rtc_cmd_tx.try_send(RtcCmd::Client(client_msg));
        }
    }

    async fn send(&self, payload: &[u8]) -> bool {
        if self.may_skip && self.channel.outstanding_bytes().await.unwrap_or(0) > MAX_UNSENT_BYTES {
            return true;
        }
        self.channel.send(BytesMut::from(payload)).await.is_ok()
    }
}

async fn negotiate(
    state: Arc<AppState>,
    offer_sdp: String,
) -> Result<(String, RtcSession), String> {
    let offer = RTCSessionDescription::offer(offer_sdp).map_err(|_| INVALID_OFFER)?;

    let (control_tx, control_rx) = mpsc::channel(CONTROL_QUEUE_PACKETS);
    let (game_tx, game_rx) = mpsc::channel(GAME_QUEUE_PACKETS);
    let (rtc_cmd_tx, rtc_cmd_rx) = mpsc::channel(ROOM_COMMAND_CAPACITY);
    let player_id = PlayerId(state.next_player_id.fetch_add(1, Ordering::Relaxed));
    let peer = Arc::new(Peer {
        player_id,
        max_message_bytes: state.max_message_bytes,
        rtc_cmd_tx: rtc_cmd_tx.clone(),
        control_rx: Mutex::new(Some(control_rx)),
        game_rx: Mutex::new(Some(game_rx)),
        gathered: Notify::new(),
        closed: Arc::new(Notify::new()),
    });

    let peer_connection = open_peer_connection(Arc::clone(&peer))
        .await
        .map_err(|err| {
            error!("rtc setup failed: {err}");
            SETUP_FAILED
        })?;
    let answer_sdp = match answer(peer_connection.as_ref(), &peer, offer).await {
        Ok(sdp) => sdp,
        Err(message) => {
            let _ = peer_connection.close().await;
            return Err(message.to_string());
        }
    };

    let links = Links {
        control: control_tx,
        game: game_tx,
    };
    let session_task = tokio::spawn(serve_player(state, player_id, links, rtc_cmd_rx));

    Ok((
        answer_sdp,
        RtcSession {
            player_id,
            peer_connection,
            peer,
            rtc_cmd_tx,
            session_task,
        },
    ))
}

async fn open_peer_connection(
    peer: Arc<Peer>,
) -> Result<Arc<dyn PeerConnection>, webrtc::error::Error> {
    let mut ice_servers = vec![RTCIceServer {
        urls: vec!["stun:stun.l.google.com:19302".to_string()],
        ..Default::default()
    }];
    ice_servers.extend(load_turn_server());

    let peer_connection = PeerConnectionBuilder::new()
        .with_configuration(
            RTCConfigurationBuilder::new()
                .with_ice_servers(ice_servers)
                .build(),
        )
        .with_setting_engine(
            SettingEngineBuilder::new()
                .with_multicast_dns_mode(MulticastDnsMode::Disabled)
                .build(),
        )
        .with_udp_addrs(vec!["0.0.0.0:0"])
        .with_handler(peer)
        .build()
        .await?;
    Ok(Arc::new(peer_connection))
}

async fn answer(
    peer_connection: &dyn PeerConnection,
    peer: &Peer,
    offer: RTCSessionDescription,
) -> Result<String, &'static str> {
    peer_connection
        .set_remote_description(offer)
        .await
        .map_err(|_| INVALID_OFFER)?;
    let answer = peer_connection
        .create_answer(None)
        .await
        .map_err(|_| SETUP_FAILED)?;
    peer_connection
        .set_local_description(answer)
        .await
        .map_err(|_| SETUP_FAILED)?;
    let _ = tokio::time::timeout(GATHER_TIMEOUT, peer.gathered.notified()).await;
    let description = peer_connection.local_description().await;
    Ok(description.ok_or(SETUP_FAILED)?.sdp)
}

async fn serve_player(
    state: Arc<AppState>,
    player_id: PlayerId,
    links: Links,
    mut rtc_cmd_rx: mpsc::Receiver<RtcCmd>,
) {
    let mut current_room: Option<Arc<RoomHandle>> = None;
    let mut card = PlayerCard {
        username: format!("player{}", player_id.0),
        look: None,
        color: None,
    };
    while let Some(RtcCmd::Client(client_msg)) = rtc_cmd_rx.recv().await {
        handle_client_msg(
            &state,
            &mut current_room,
            &mut card,
            player_id,
            client_msg,
            &links,
        )
        .await;
    }
    if current_room.is_some() {
        state.room_manager.leave_player(player_id).await;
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
    if let Some(reason) = version_mismatch(version) {
        return Err(reason.to_string());
    }
    let map = load_map(&state.map_dir, map_name).ok_or("the server does not have this map")?;
    let config = RoomConfig {
        name: room_ref.to_string(),
        max_players: state.max_players_per_room,
        tick_rate: crate::constants::TICK_RATE_HZ,
    };
    state
        .room_manager
        .enter(player_id, card, &config, &map, links)
        .await
}

fn load_map(map_dir: &Path, map_name: &str) -> Option<GameMap> {
    let is_plain = |c: char| c.is_ascii_alphanumeric() || matches!(c, '-' | '_');
    if !map_name.chars().all(is_plain) {
        return None;
    }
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

    Some(RTCIceServer {
        urls: vec![turn_url],
        username,
        credential,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn state() -> Arc<AppState> {
        Arc::new(AppState {
            room_manager: Arc::new(RoomManager::new(1, 8)),
            next_player_id: AtomicU64::new(1),
            map_dir: PathBuf::from("../client/public/maps"),
            max_connections_per_ip: 1,
            max_message_bytes: MAX_MESSAGE_BYTES,
            max_players_per_room: 8,
            ip_connections: tokio::sync::Mutex::new(HashMap::new()),
        })
    }

    #[tokio::test]
    async fn a_page_closed_while_connecting_frees_its_place() {
        let state = state();
        let address = SocketAddr::from(([10, 0, 0, 1], 1));
        let offer = "v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n";
        let request = rtc_post_handler(
            ConnectInfo(address),
            State(Arc::clone(&state)),
            axum::http::HeaderMap::new(),
            serde_json::json!({ "type": "offer", "sdp": offer }).to_string(),
        );
        let answered = tokio::select! {
            biased;
            _ = request => true,
            () = std::future::ready(()) => false,
        };
        assert!(!answered);

        let freed = async {
            loop {
                tokio::time::sleep(Duration::from_millis(10)).await;
                if state.ip_connections.lock().await.is_empty() {
                    break;
                }
            }
        };
        assert!(tokio::time::timeout(Duration::from_secs(5), freed)
            .await
            .is_ok());
    }

    #[test]
    fn the_last_forwarded_address_counts_and_only_from_a_local_proxy() {
        let mut headers = axum::http::HeaderMap::new();
        headers.append(
            "x-forwarded-for",
            "1.1.1.1, 2.2.2.2".parse().expect("header"),
        );
        let local = IpAddr::from([127, 0, 0, 1]);
        let outside = IpAddr::from([3, 3, 3, 3]);
        assert_eq!(client_ip(local, &headers), IpAddr::from([2, 2, 2, 2]));
        assert_eq!(client_ip(outside, &headers), outside);
    }

    #[test]
    fn an_offer_can_not_list_endless_addresses() {
        let offer = |count: usize| {
            let sdp = "a=candidate:1 1 udp 1 10.0.0.1 9 typ host\r\n".repeat(count);
            serde_json::json!({ "type": "offer", "sdp": sdp }).to_string()
        };
        assert!(parse_offer(&offer(MAX_OFFER_CANDIDATES)).is_ok());
        assert!(parse_offer(&offer(MAX_OFFER_CANDIDATES + 1)).is_err());
    }

    #[test]
    fn a_flood_of_messages_waits_for_the_next_second() {
        let mut allowance = Allowance::new();
        let start = allowance.since;
        let taken = |allowance: &mut Allowance, now| {
            (0..MAX_MESSAGES_PER_SECOND * 2)
                .filter(|_| allowance.take(now))
                .count()
        };
        let limit = MAX_MESSAGES_PER_SECOND as usize;
        assert_eq!(taken(&mut allowance, start), limit);
        assert_eq!(taken(&mut allowance, start), 0);
        let later = start + Duration::from_secs(1);
        assert_eq!(taken(&mut allowance, later), limit);
    }

    #[test]
    fn maps_load_only_from_the_map_folder() {
        let maps = state().map_dir.clone();
        assert!(load_map(&maps, "crucible").is_some());
        assert!(load_map(&maps, "../maps/crucible").is_none());
    }
}
