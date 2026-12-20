use match_rules::{Match, Mode, Phase, Recipe, Winner};
fn live(mode: Mode, n: u64) -> Match {
    let mut m = Match::new(Recipe::preset(mode).with_limits(600,1),0);
    for id in 1..=n {
        m.add_player(id,"p");
        m.set_ready(id,true);
    }
    m.step(0);
    m.step(3000);
    assert_eq!(m.phase(),Phase::Live);
    m
}
fn main() {
    for (a,b) in [(1,2),(2,1)] {
        let mut m = live(Mode::Arena,2);
        m.step(93000);
        assert!(m.draining());
        assert!(m.record_kill(a,Some(a)));
        assert!(!m.record_kill(b,Some(b)));
        println!("Drain deaths {a},{b} -> {:?}",m.winner());
        assert_eq!(m.winner(),Some(Winner::Player(b)));
    }
    let mut m = live(Mode::Ffa,2);
    m.set_ready(1,true);
    m.set_ready(2,true);
    m.record_kill(2,Some(1));
    assert_eq!(m.phase(),Phase::Ended);
    m.step(3016);
    println!("Live votes -> one tick after finish {:?}",m.phase());
    assert_eq!(m.phase(),Phase::Countdown);
    let mut m = live(Mode::Team,3);
    m.remove_player(2);
    m.step(3016);
    println!("After only blue leaves -> {:?}, teams {},{}",m.phase(),m.team_of(1),m.team_of(3));
    assert_eq!((m.phase(),m.team_of(1),m.team_of(3)),(Phase::Live,1,1));
}
