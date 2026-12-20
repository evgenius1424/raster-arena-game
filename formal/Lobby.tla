---- MODULE Lobby ----
EXTENDS Naturals, Sequences, FiniteSets
CONSTANT Case
VARIABLES roster, started, error
P == 1..3
R == 1..2
Members(r) == {roster[r][i] : i \in DOMAIN roster[r]}
Free(p) == \A r \in R : p \notin Members(r)
Init == /\ roster = [r \in R |-> <<>>]
        /\ started = {}
        /\ error = ""
Create(p,r) ==
    /\ Free(p) \/ Case = "Double"
    /\ roster[r] = <<>> \/ Case = "Replace"
    /\ roster' = [roster EXCEPT ![r] = <<p>>]
    /\ started' = started \ {r}
    /\ error' = IF roster[r] # <<>> THEN "lost room" ELSE ""
Join(p,r) ==
    /\ roster[r] # <<>> /\ r \notin started
    /\ UNCHANGED started
    /\ IF p \in Members(r)
       THEN /\ UNCHANGED roster
            /\ error' = IF Case = "Retry" /\ Len(roster[r]) = 2 THEN "full" ELSE ""
       ELSE /\ Free(p) /\ Len(roster[r]) < 2
            /\ roster' = [roster EXCEPT ![r] = Append(@,p)]
            /\ UNCHANGED error
Leave(p,r) ==
    /\ p \in Members(r)
    /\ roster' = [roster EXCEPT ![r] = SelectSeq(@,LAMBDA x : x # p)]
    /\ started' = IF Len(roster[r]) = 1 THEN started \ {r} ELSE started
    /\ UNCHANGED error
Start(p,r) ==
    /\ roster[r] # <<>> /\ Head(roster[r]) = p
    /\ started' = started \cup {r}
    /\ UNCHANGED <<roster,error>>
Next == \E p \in P, r \in R : Create(p,r) \/ Join(p,r) \/ Leave(p,r) \/ Start(p,r)
Exclusive == Members(1) \cap Members(2) = {}
Integrity == error = ""
Capacity == \A r \in R : Len(roster[r]) <= 2 /\ Len(roster[r]) = Cardinality(Members(r))
HasHost == \A r \in started : roster[r] # <<>>
====
