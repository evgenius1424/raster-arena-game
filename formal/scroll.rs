// Minimal two-weapon fixture for the extracted input helper.
mod constants { pub const WEAPON_COUNT: usize = 2; }
#[derive(Default)]
struct PlayerInput {
    key_left:bool, key_right:bool, key_up:bool, key_down:bool,
    facing_left:bool, aim_angle:f32, weapon_switch:Option<usize>, weapon_scroll:i8
}
#[derive(Default)]
struct PlayerState {
    key_left:bool, key_right:bool, key_up:bool, key_down:bool,
    facing_left:bool, aim_angle:f32, weapons:[bool;2], current_weapon:i32
}
fn main() {
    let input = PlayerInput { weapon_scroll:1, ..Default::default() };
    let mut state = PlayerState { weapons:[true,true], ..Default::default() };
    for expected in [1,0] {
        apply_input_to_state(&input,&mut state);
        println!("Same packet -> weapon {}",state.current_weapon);
        assert_eq!(state.current_weapon,expected);
    }
}
