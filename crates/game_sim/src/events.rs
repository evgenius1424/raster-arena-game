#[derive(Debug, Clone, PartialEq)]
pub enum SimEvent {
    WeaponFired {
        player_id: u64,
        weapon_id: i32,
    },
    ProjectileSpawn {
        id: u64,
        kind: u8,
        x: f32,
        y: f32,
        velocity_x: f32,
        velocity_y: f32,
        owner_id: u64,
    },
    Rail {
        player_id: u64,
        start_x: f32,
        start_y: f32,
        end_x: f32,
        end_y: f32,
    },
    Shaft {
        player_id: u64,
        start_x: f32,
        start_y: f32,
        end_x: f32,
        end_y: f32,
    },
    BulletImpact {
        player_id: u64,
        x: f32,
        y: f32,
        radius: f32,
    },
    Gauntlet {
        player_id: u64,
        x: f32,
        y: f32,
    },
    Explosion {
        id: u64,
        owner_id: u64,
        x: f32,
        y: f32,
        kind: u8,
    },
    Damage {
        attacker_id: u64,
        target_id: u64,
        amount: i32,
        killed: bool,
    },
}
