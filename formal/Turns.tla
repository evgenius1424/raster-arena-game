---- MODULE Turns ----
EXTENDS Integers, FiniteSets, Sequences
CONSTANTS Kept, Retry, Packet, SumEvery, Delay, SlowFrame
VARIABLES beat, kept, ack, sent, turns, acks, frames, at, synced, good, calm
vars == <<beat, kept, ack, sent, turns, acks, frames, at, synced, good, calm>>

Never == 99
Far == Kept + Delay + SlowFrame + 2
Older(age) == IF age = Never THEN Never ELSE IF age < Far THEN age + 1 ELSE Far
Least(a, b) == IF a < b THEN a ELSE b
HasSum(age) == (beat + SumEvery * Far - age) % SumEvery = 0

Init ==
    /\ beat = 0 /\ kept = 0 /\ ack = Never /\ sent = Never
    /\ turns = {} /\ acks = {} /\ frames = <<>>
    /\ at = Never /\ synced = FALSE /\ good = TRUE /\ calm = FALSE

InTime ==
    /\ \A i \in 1..Len(frames) : frames[i] < (IF calm THEN 1 ELSE SlowFrame)
    /\ calm => \A packet \in turns \cup acks : packet.age < 1
Tick ==
    LET have == Least(kept + 1, Kept)
        heard == Older(ack)
        waited == Older(sent)
        resend == (heard = Never \/ heard > have) /\ (waited = Never \/ waited >= Retry)
        first == Least(heard, waited) - 1
        last == IF first < Packet THEN 0 ELSE first - Packet + 1
        fresh == IF ~resend /\ first \in 0..have - 1
                 THEN {[first |-> first, last |-> last, age |-> 0]} ELSE {}
    IN /\ InTime
       /\ beat' = (beat + 1) % SumEvery /\ kept' = have /\ ack' = heard
       /\ sent' = IF resend THEN 0 ELSE waited
       /\ turns' = fresh \cup {[first |-> t.first + 1, last |-> t.last + 1, age |-> t.age + 1] :
                                t \in {t \in turns : t.age < Delay}}
       /\ acks' = {[at |-> IF synced THEN Older(at) ELSE Never, age |-> 0]}
                  \cup {[at |-> Older(a.at), age |-> a.age + 1] : a \in {a \in acks : a.age < Delay}}
       /\ frames' = [i \in 1..Len(frames) |-> frames[i] + 1] \o (IF resend THEN <<0>> ELSE <<>>)
       /\ at' = Older(at)
       /\ UNCHANGED <<synced, good, calm>>

TakeAck ==
    \E a \in acks :
        /\ acks' = acks \ {a}
        /\ ack' = IF a.at = Never THEN Never ELSE Least(ack, a.at)
        /\ UNCHANGED <<beat, kept, sent, turns, frames, at, synced, good, calm>>
TakeTurns ==
    \E t \in turns :
        /\ turns' = turns \ {t}
        /\ IF synced /\ t.first >= at - 1 /\ t.last <= at - 1
           THEN LET caught == {age \in t.last..at - 1 : ~good /\ HasSum(age)}
                IN IF caught = {} THEN at' = t.last /\ UNCHANGED synced
                   ELSE at' = (CHOOSE a \in caught : \A b \in caught : a >= b) /\ synced' = FALSE
           ELSE UNCHANGED <<at, synced>>
        /\ UNCHANGED <<beat, kept, ack, sent, acks, frames, good, calm>>
TakeFrame ==
    /\ frames # <<>> /\ frames' = Tail(frames)
    /\ IF synced /\ Head(frames) >= at THEN UNCHANGED <<at, synced, good>>
       ELSE at' = Head(frames) /\ synced' = TRUE /\ good' = TRUE
    /\ UNCHANGED <<beat, kept, ack, sent, turns, acks, calm>>

LoseFrame ==
    /\ ~calm /\ frames # <<>> /\ frames' = SubSeq(frames, 1, Len(frames) - 1)
    /\ UNCHANGED <<beat, kept, ack, sent, turns, acks, at, synced, good, calm>>
Drift ==
    /\ ~calm /\ synced /\ good' = FALSE
    /\ UNCHANGED <<beat, kept, ack, sent, turns, acks, frames, at, synced, calm>>
CalmDown ==
    /\ calm' = TRUE
    /\ UNCHANGED <<beat, kept, ack, sent, turns, acks, frames, at, synced, good>>

Next == Tick \/ TakeAck \/ TakeTurns \/ TakeFrame \/ LoseFrame \/ Drift \/ CalmDown
Spec ==
    /\ Init /\ [][Next]_vars
    /\ WF_vars(Tick) /\ WF_vars(TakeAck) /\ WF_vars(TakeTurns) /\ WF_vars(TakeFrame)

InStep == synced /\ good /\ at <= 2
AckIsTrue == synced /\ ack # Never => ack >= at
FramesAreRare == Len(frames) <= 1 + SlowFrame \div Retry
CatchesUp == <>calm => <>[](InStep /\ frames = <<>>)
====
