---- MODULE Match ----
EXTENDS Naturals, FiniteSets
CONSTANT Case
VARIABLES phase, mode, players, ready, alive, score, outcome, credited
vars == <<phase,mode,players,ready,alive,score,outcome,credited>>
P == 1..3
Zero == [p \in P |-> 0]
Reset ==
    /\ phase' = "warm" /\ score' = Zero /\ outcome' = 0
    /\ ready' = {} /\ alive' = {} /\ credited' = 0
Init == /\ phase = "warm" /\ players = {} /\ mode \in {"arena","ffa"}
        /\ ready = {} /\ alive = {} /\ score = Zero /\ outcome = 0 /\ credited = 0
Playing == phase \in {"live","OT"}
Enough == Cardinality(players) >= 2
Roster(p) ==
    /\ UNCHANGED mode
    /\ players' = IF p \in players THEN players \ {p} ELSE players \cup {p}
    /\ IF Cardinality(players') < 2 /\ phase # "ended"
       THEN Reset
       ELSE /\ ready' = ready \ {p}
            /\ score' = [score EXCEPT ![p] = 0]
            /\ alive' = IF Playing /\ mode = "ffa" THEN players' ELSE alive \ {p}
            /\ credited' = 0 /\ UNCHANGED <<phase,outcome>>
Vote(p) ==
    /\ p \in players
    /\ phase \in {"warm","ended"} \/ (Case = "Vote" /\ Playing)
    /\ ready' = IF p \in ready THEN ready \ {p} ELSE ready \cup {p}
    /\ UNCHANGED <<phase,mode,players,alive,score,outcome,credited>>
Clock ==
    /\ UNCHANGED <<players,mode>>
    /\ CASE phase = "warm" ->
              /\ phase' = IF Enough THEN "count" ELSE "warm"
              /\ UNCHANGED <<alive,score,outcome,ready,credited>>
         [] phase = "count" ->
              /\ phase' = "live" /\ ready' = {} /\ alive' = players
              /\ credited' = 0 /\ UNCHANGED <<score,outcome>>
         [] phase = "ended" ->
              /\ phase' = IF Enough /\ ready = players THEN "count" ELSE "warm"
              /\ ready' = {} /\ alive' = {} /\ outcome' = 0 /\ score' = Zero
              /\ credited' = 0
         [] Playing ->
              LET top == {p \in players : \A q \in players : score[p] >= score[q]}
                  tie == Cardinality(top) > 1
              IN /\ mode = "ffa"
                 /\ phase' = IF tie /\ phase = "live" THEN "OT" ELSE "ended"
                 /\ outcome' = IF tie THEN 0 ELSE CHOOSE p \in top : TRUE
                 /\ UNCHANGED <<alive,score,ready,credited>>
Award(p) ==
    /\ score' = [score EXCEPT ![p] = @ + 1]
    /\ phase' = IF score'[p] = 2 \/ phase = "OT" THEN "ended"
                ELSE IF mode = "arena" THEN "count" ELSE phase
    /\ outcome' = IF phase' = "ended" THEN p ELSE 0
Frag ==
    /\ Playing /\ mode = "ffa"
    /\ \E p \in alive : Award(p)
    /\ UNCHANGED <<mode,players,ready,alive,credited>>
Drain ==
    /\ Playing /\ mode = "arena" /\ Cardinality(alive) >= 2
    /\ UNCHANGED <<mode,players,ready>>
    /\ \E deaths \in SUBSET alive :
        LET survivors == alive \ deaths
            premature == Case = "Batch" /\ survivors = {}
        IN /\ deaths # {}
           /\ alive' = survivors
           /\ IF Cardinality(survivors) = 1 \/ premature
              THEN \E p \in (IF premature THEN alive ELSE survivors) : Award(p) /\ credited' = p
              ELSE /\ credited' = 0 /\ phase' = IF survivors = {} THEN "count" ELSE "live"
                   /\ UNCHANGED <<score,outcome>>
Next == \/ \E p \in P : Roster(p) \/ Vote(p)
        \/ Clock \/ Frag \/ Drain
        \/ /\ Reset /\ UNCHANGED players /\ mode' \in {"ffa","arena"}
Spec == Init /\ [][Next]_vars /\ WF_vars(Clock)
Safety == /\ alive \subseteq players /\ ready \subseteq players
          /\ (Playing => Enough) /\ score \in [P -> 0..2]
          /\ (outcome # 0 => phase = "ended")
Ballot == [][(Playing /\ phase' = "ended") => ready' = {}]_vars
FairAward == credited = 0 \/ credited \in alive
Progress == (phase = "count" ~> phase # "count") /\ (phase = "ended" ~> phase # "ended")
====
