---- MODULE Input ----
EXTENDS Naturals
CONSTANT Case
VARIABLES last, pending, applied
Init == last = 0 /\ pending = FALSE /\ applied = {}
Receive(n) ==
    /\ n > last \/ (Case = "Equal" /\ n = last)
    /\ last' = n /\ pending' = TRUE /\ UNCHANGED applied
Tick == /\ UNCHANGED last
        /\ pending' = (pending /\ Case = "Hold")
        /\ applied' = IF pending THEN applied \cup {last} ELSE applied
Next == Tick \/ \E n \in 1..3 : Receive(n)
AtMostOnce == ~(pending /\ last \in applied)
====
