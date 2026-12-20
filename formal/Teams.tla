---- MODULE Teams ----
EXTENDS Naturals, FiniteSets
CONSTANT Case
VARIABLES red, blue, live
Init == red = {} /\ blue = {} /\ live = FALSE
Opposed == red # {} /\ blue # {}
Roster(p) ==
    IF p \in red \cup blue
    THEN /\ red' = red \ {p} /\ blue' = blue \ {p}
    ELSE IF Cardinality(red) <= Cardinality(blue)
         THEN /\ red' = red \cup {p} /\ UNCHANGED blue
         ELSE /\ blue' = blue \cup {p} /\ UNCHANGED red
Enough == IF Case = "Count" THEN Cardinality(red \cup blue) >= 2 ELSE Opposed
Next == \/ /\ \E p \in 1..4 : Roster(p)
           /\ live' = (live /\ Enough')
        \/ /\ UNCHANGED <<red,blue>> /\ live' = Enough
Valid == (live => Opposed) /\ red \cap blue = {}
====
