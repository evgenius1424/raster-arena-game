---- MODULE Match ----
EXTENDS Integers, Sequences, FiniteSets
CONSTANTS Modes, Bugs
VARIABLE m

P == 1..3
Gone == 9
Limit == 2
Floor == -1
Draw == <<"draw", 0>>
None == <<"none", 0>>
Nobody == [p \in P |-> 0]
Level == [t \in 1..2 |-> 0]

Players(s) == {s.roster[i] : i \in 1..Len(s.roster)}
Scoring(s) == s.phase \in {"live", "overtime"}
Size(s, t) == Cardinality({p \in Players(s) : s.team[p] = t})
Enough(s) ==
    /\ Len(s.roster) >= (IF s.mode = "practice" THEN 1 ELSE 2)
    /\ s.mode = "team" => Size(s, 1) > 0 /\ Size(s, 2) > 0
Points(s) == IF s.mode = "team" THEN {s.side[1], s.side[2]} ELSE {s.score[p] : p \in Players(s)}
Leader(s) ==
    IF s.mode = "team"
    THEN IF s.side[1] > s.side[2] THEN <<"team", 1>>
         ELSE IF s.side[2] > s.side[1] THEN <<"team", 2>> ELSE Draw
    ELSE LET top == {p \in Players(s) : \A q \in Players(s) : s.score[p] >= s.score[q]}
         IN IF Cardinality(top) = 1 THEN <<"player", CHOOSE p \in top : TRUE>> ELSE Draw

Reassign(s) ==
    LET place(p) == CHOOSE i \in 1..Len(s.roster) : s.roster[i] = p
    IN [s EXCEPT !.team = [p \in P |->
            IF s.mode = "team" /\ p \in Players(s) THEN 1 + ((place(p) - 1) % 2) ELSE 0]]
Enter(s, phase) == [s EXCEPT !.phase = phase, !.warm = @ /\ phase = "warmup"]
Finish(s, winner) == Enter([s EXCEPT !.winner = winner], "ended")
Restart(s) ==
    Enter([s EXCEPT !.score = Nobody, !.side = Level, !.ready = {}, !.out = {}, !.warm = FALSE,
                    !.started = FALSE, !.check = FALSE, !.winner = None],
          IF s.mode = "practice" THEN "live" ELSE "warmup")
SetMode(s, mode) == Restart(Reassign([s EXCEPT !.mode = mode]))

Join(s, p) ==
    [s EXCEPT !.roster = Append(@, p),
              !.team[p] = IF s.mode # "team" THEN 0 ELSE IF Size(s, 1) <= Size(s, 2) THEN 1 ELSE 2,
              !.out = IF s.mode = "arena" /\ Scoring(s) THEN @ \cup {p} ELSE @]
Leave(s, p) ==
    [s EXCEPT !.roster = SelectSeq(@, LAMBDA q : q # p),
              !.team[p] = 0, !.score[p] = 0, !.ready = @ \ {p}, !.out = @ \ {p},
              !.check = @ \/ (Scoring(s) /\ (s.mode = "arena" \/ "overtime" \notin Bugs))]
Vote(s, p) == [s EXCEPT !.ready = IF p \in @ THEN @ \ {p} ELSE @ \cup {p}]

ScoreEnd(s) ==
    IF \/ s.phase = "overtime" /\ Leader(s) # Draw
       \/ s.mode # "practice" /\ \E n \in Points(s) : n >= Limit
    THEN Finish(s, Leader(s)) ELSE s
Pay(s, p, n) ==
    CASE s.mode = "arena" -> s
      [] s.mode = "team" -> [s EXCEPT !.side[s.team[p]] = @ + n]
      [] OTHER -> [s EXCEPT !.score[p] = @ + n]
Kill(s, victim, attacker) ==
    LET suicide == attacker = victim \/ (attacker = Gone /\ "blame" \in Bugs)
        friendly == s.mode = "team" /\ attacker # Gone /\ s.team[attacker] = s.team[victim]
        paid == IF suicide THEN Pay(s, victim, -1)
                ELSE IF attacker = Gone THEN s
                ELSE Pay(s, attacker, IF friendly THEN -1 ELSE 1)
    IN IF s.mode = "arena"
       THEN [paid EXCEPT !.out = @ \cup {victim}, !.check = TRUE]
       ELSE ScoreEnd(paid)

RoundEnd(s) ==
    LET alive == Players(s) \ s.out
        won == [s EXCEPT !.score = [p \in P |-> @[p] + IF alive = {p} THEN 1 ELSE 0]]
        after == ScoreEnd(won)
    IN IF Cardinality(alive) > 1 THEN s
       ELSE IF after.phase = "ended" THEN after ELSE Enter(won, "countdown")
Checked(s) ==
    LET open == [s EXCEPT !.check = FALSE]
    IN IF ~s.check \/ ~Scoring(s) THEN open
       ELSE IF s.mode = "arena" THEN RoundEnd(open)
       ELSE IF s.phase = "overtime" /\ Enough(s) THEN ScoreEnd(open) ELSE open

Warmup(s, late) ==
    IF ~Enough(s)
    THEN LET waits == [s EXCEPT !.warm = FALSE]
         IN IF Len(s.roster) >= 2 THEN Reassign(waits) ELSE waits
    ELSE IF s.ready = Players(s) \/ (late /\ s.warm) THEN Enter(s, "countdown")
    ELSE [s EXCEPT !.warm = TRUE]
Countdown(s, late) ==
    IF ~Enough(s) THEN IF "countdown" \in Bugs THEN Enter(s, "warmup") ELSE Restart(s)
    ELSE IF ~late THEN s
    ELSE Enter([s EXCEPT !.score = IF s.started THEN @ ELSE Nobody,
                         !.side = IF s.started THEN @ ELSE Level,
                         !.ready = {}, !.out = {}, !.started = TRUE], "live")
Live(s, late) ==
    IF s.mode = "practice" THEN s
    ELSE IF ~Enough(s) THEN Restart(s)
    ELSE IF ~late \/ s.mode = "arena" THEN s
    ELSE IF Leader(s) = Draw THEN Enter(s, "overtime") ELSE Finish(s, Leader(s))
Overtime(s, late) ==
    IF ~Enough(s) THEN Restart(s)
    ELSE IF late THEN Finish(s, IF "overtime" \in Bugs THEN Draw ELSE Leader(s)) ELSE s
Ended(s, late) ==
    IF Enough(s) /\ s.ready = Players(s) THEN Enter(Restart(s), "countdown")
    ELSE IF late THEN Restart(s) ELSE s
Step(s, late) ==
    LET now == Checked(s)
        due == late /\ now.phase = s.phase
    IN CASE now.phase = "warmup" -> Warmup(now, due)
         [] now.phase = "countdown" -> Countdown(now, due)
         [] now.phase = "live" -> Live(now, due)
         [] now.phase = "overtime" -> Overtime(now, due)
         [] now.phase = "ended" -> Ended(now, due)

Bounded(s) ==
    /\ \A p \in P : s.score[p] \in Floor..Limit
    /\ \A t \in 1..2 : s.side[t] \in Floor..Limit

Init ==
    \E mode \in Modes : m = Restart([mode |-> mode, phase |-> "warmup", roster |-> <<>>,
        team |-> Nobody, score |-> Nobody, side |-> Level, ready |-> {}, out |-> {},
        started |-> FALSE, warm |-> FALSE, check |-> FALSE, winner |-> None])

DoStep == m' = Step(m, FALSE)
DoLate == m' = Step(m, TRUE)
DoJoin == \E p \in P \ Players(m) : m' = Join(m, p)
DoLeave == \E p \in Players(m) : m' = Leave(m, p)
DoVote == m.phase \in {"warmup", "ended"} /\ \E p \in Players(m) : m' = Vote(m, p)
DoKill(attackers) ==
    /\ Scoring(m)
    /\ \E victim \in Players(m) \ m.out, attacker \in attackers : m' = Kill(m, victim, attacker)
    /\ Bounded(m')
DoReset == m' = Restart(m) \/ \E mode \in Modes : m' = SetMode(m, mode)
Next ==
    DoStep \/ DoLate \/ DoJoin \/ DoLeave \/ DoVote \/ DoKill(Players(m) \cup {Gone}) \/ DoReset
Spec == Init /\ [][Next]_m /\ WF_m(DoLate)

TypeOK ==
    /\ m.ready \subseteq Players(m) /\ m.out \subseteq Players(m)
    /\ \A p \in P : m.team[p] \in (IF m.mode = "team" /\ p \in Players(m) THEN 1..2 ELSE {0})
    /\ Bounded(m)
WinnerOnlyAtTheEnd == (m.winner # None) <=> (m.phase = "ended")
WarmupStartsClean ==
    m.phase = "warmup" => m.score = Nobody /\ m.side = Level /\ m.out = {} /\ ~m.started
FirstRoundStartsLevel == m.phase = "countdown" /\ ~m.started => m.score = Nobody /\ m.side = Level
RoundHasOpponents ==
    m.mode = "arena" /\ m.phase = "live" /\ ~m.check => Cardinality(Players(m) \ m.out) >= 2

LeaderWins == [][(m.phase # "ended" /\ m'.phase = "ended") => m'.winner = Leader(m')]_m
VotesAreForTheNextMatch == [][(Scoring(m) /\ m'.phase = "ended") => m'.ready = {}]_m
QuittersKeepTheSideScore == [][DoLeave => m'.side = m.side]_m
GoneShootersCostNothing == [][DoKill({Gone}) => m'.score = m.score /\ m'.side = m.side]_m
LastLeaderWinsOvertime ==
    [][(DoStep /\ m.phase = "overtime" /\ m.check /\ Enough(m) /\ Leader(m) # Draw)
        => m'.phase = "ended"]_m
TimedLive == m.phase = "live" /\ m.mode \in {"ffa", "team"}
Progress ==
    /\ m.phase = "countdown" ~> m.phase # "countdown"
    /\ m.phase = "overtime" ~> m.phase # "overtime"
    /\ m.phase = "ended" ~> m.phase # "ended"
    /\ TimedLive ~> ~TimedLive
====
