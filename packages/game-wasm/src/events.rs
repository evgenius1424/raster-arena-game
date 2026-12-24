use game_sim::SimEvent;
use js_sys::{Array, Object, Reflect};
use physics_core::projectile::ProjectileKind;
use wasm_bindgen::JsValue;

pub fn events_to_js(events: &[SimEvent]) -> Array {
    events.iter().map(event_to_js).collect()
}

fn event_to_js(event: &SimEvent) -> JsValue {
    match *event {
        SimEvent::WeaponFired {
            player_id,
            weapon_id,
        } => object(
            "weapon_fired",
            &[
                ("player_id", player_id as f64),
                ("weapon_id", weapon_id as f64),
            ],
        ),
        SimEvent::ProjectileSpawn {
            id,
            kind,
            x,
            y,
            velocity_x,
            velocity_y,
            owner_id,
        } => with_kind(
            kind,
            object(
                "projectile_spawn",
                &[
                    ("id", id as f64),
                    ("x", x as f64),
                    ("y", y as f64),
                    ("velocity_x", velocity_x as f64),
                    ("velocity_y", velocity_y as f64),
                    ("owner_id", owner_id as f64),
                ],
            ),
        ),
        SimEvent::Rail {
            player_id,
            start_x,
            start_y,
            end_x,
            end_y,
        } => beam("rail", player_id, [start_x, start_y, end_x, end_y]),
        SimEvent::Shaft {
            player_id,
            start_x,
            start_y,
            end_x,
            end_y,
        } => beam("shaft", player_id, [start_x, start_y, end_x, end_y]),
        SimEvent::BulletImpact {
            player_id,
            x,
            y,
            radius,
        } => object(
            "bullet_impact",
            &[
                ("player_id", player_id as f64),
                ("x", x as f64),
                ("y", y as f64),
                ("radius", radius as f64),
            ],
        ),
        SimEvent::Gauntlet { player_id, x, y } => object(
            "gauntlet",
            &[
                ("player_id", player_id as f64),
                ("x", x as f64),
                ("y", y as f64),
            ],
        ),
        SimEvent::Explosion { id, x, y, kind, .. } => with_kind(
            kind,
            object(
                "explosion",
                &[("id", id as f64), ("x", x as f64), ("y", y as f64)],
            ),
        ),
        SimEvent::Damage {
            attacker_id,
            target_id,
            amount,
            killed,
        } => {
            let damage = object(
                "damage",
                &[
                    ("attacker_id", attacker_id as f64),
                    ("target_id", target_id as f64),
                    ("amount", amount as f64),
                ],
            );
            set(&damage, "killed", killed.into());
            damage
        }
    }
    .into()
}

fn beam(kind: &str, player_id: u64, [start_x, start_y, end_x, end_y]: [f32; 4]) -> Object {
    object(
        kind,
        &[
            ("player_id", player_id as f64),
            ("start_x", start_x as f64),
            ("start_y", start_y as f64),
            ("end_x", end_x as f64),
            ("end_y", end_y as f64),
        ],
    )
}

fn with_kind(kind: u8, event: Object) -> Object {
    let name = match ProjectileKind::from_u8(kind) {
        Some(ProjectileKind::Grenade) => "grenade",
        Some(ProjectileKind::Plasma) => "plasma",
        Some(ProjectileKind::Bfg) => "bfg",
        _ => "rocket",
    };
    set(&event, "kind", name.into());
    event
}

fn object(kind: &str, numbers: &[(&str, f64)]) -> Object {
    let event = Object::new();
    set(&event, "type", kind.into());
    for &(key, value) in numbers {
        set(&event, key, value.into());
    }
    event
}

fn set(object: &Object, key: &str, value: JsValue) {
    let _ = Reflect::set(object, &JsValue::from_str(key), &value);
}
