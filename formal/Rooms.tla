---- MODULE Rooms ----
EXTENDS Integers, Sequences, FiniteSets
CONSTANTS Players, RoomIds, Space, Bugs
VARIABLES listed, made, status, used, inbox, members, step, target
vars == <<listed, made, status, used, inbox, members, step, target>>
rooms == <<listed, made, status, used, inbox, members>>

None == 0
Init ==
    /\ listed = None /\ made = 0
    /\ status = [r \in RoomIds |-> "open"] /\ used = [r \in RoomIds |-> FALSE]
    /\ inbox = [r \in RoomIds |-> <<>>] /\ members = [r \in RoomIds |-> {}]
    /\ step = [p \in Players |-> "away"] /\ target = [p \in Players |-> None]

Goes(p, where) == step' = [step EXCEPT ![p] = where]
Find(p) ==
    /\ step[p] = "looking" /\ Goes(p, "found")
    /\ IF listed # None /\ status[listed] # "closed"
       THEN target' = [target EXCEPT ![p] = listed] /\ UNCHANGED <<listed, made>>
       ELSE /\ made < Cardinality(RoomIds) /\ made' = made + 1 /\ listed' = made + 1
            /\ target' = [target EXCEPT ![p] = made + 1]
    /\ UNCHANGED <<status, used, inbox, members>>
Refused(p) == Goes(p, IF "retry" \in Bugs THEN "refused" ELSE "looking")
Ask(p) ==
    LET r == target[p] IN
    /\ step[p] = "found" /\ UNCHANGED <<listed, made, status, used, members, target>>
    /\ IF status[r] = "closed" THEN Refused(p) /\ UNCHANGED inbox
       ELSE Goes(p, "waiting") /\ inbox' = [inbox EXCEPT ![r] = Append(@, <<"join", p>>)]
Quit(p) ==
    LET r == target[p] IN
    /\ step[p] = "in" /\ Goes(p, "away") /\ UNCHANGED <<listed, made, status, used, members, target>>
    /\ inbox' = IF status[r] = "closed" THEN inbox ELSE [inbox EXCEPT ![r] = Append(@, <<"leave", p>>)]
Come(p) == step[p] = "away" /\ Goes(p, "looking") /\ UNCHANGED <<rooms, target>>

Handle(r) ==
    LET kind == Head(inbox[r])[1]
        p == Head(inbox[r])[2]
        full == Cardinality(members[r]) >= Space
    IN /\ status[r] = "open" /\ inbox[r] # <<>>
       /\ inbox' = [inbox EXCEPT ![r] = Tail(@)] /\ UNCHANGED <<listed, made, status, target>>
       /\ IF kind = "leave"
          THEN members' = [members EXCEPT ![r] = @ \ {p}] /\ UNCHANGED <<used, step>>
          ELSE IF full THEN Goes(p, "full") /\ UNCHANGED <<used, members>>
          ELSE /\ members' = [members EXCEPT ![r] = @ \cup {p}] /\ Goes(p, "in")
               /\ used' = [used EXCEPT ![r] = TRUE]
Empty(r) ==
    /\ status[r] = "open" /\ inbox[r] = <<>> /\ used[r] /\ members[r] = {}
    /\ status' = [status EXCEPT ![r] = "closing"]
    /\ UNCHANGED <<listed, made, used, inbox, members, step, target>>
Close(r) ==
    /\ status[r] = "closing" /\ status' = [status EXCEPT ![r] = "closed"]
    /\ inbox' = [inbox EXCEPT ![r] = <<>>]
    /\ step' = [p \in Players |->
            IF \E i \in 1..Len(inbox[r]) : inbox[r][i] = <<"join", p>>
            THEN IF "retry" \in Bugs THEN "refused" ELSE "looking" ELSE step[p]]
    /\ UNCHANGED <<listed, made, used, members, target>>

Next ==
    \/ \E p \in Players : Find(p) \/ Ask(p) \/ Quit(p) \/ Come(p)
    \/ \E r \in RoomIds : Handle(r) \/ Empty(r) \/ Close(r)
Spec ==
    /\ Init /\ [][Next]_vars
    /\ \A p \in Players : WF_vars(Find(p)) /\ WF_vars(Ask(p))
    /\ \A r \in RoomIds : WF_vars(Handle(r)) /\ WF_vars(Close(r))

NobodyIsTurnedAway == \A p \in Players : step[p] # "refused"
OneRoomPerCode ==
    Cardinality({r \in RoomIds : status[r] # "closed" /\ members[r] # {}}) <= 1
NeverTooMany == \A r \in RoomIds : Cardinality(members[r]) <= Space
SeatedWhereTheyThink ==
    \A p \in Players : step[p] = "in" => p \in members[target[p]] /\ status[target[p]] = "open"
EveryoneGetsAnAnswer ==
    \A p \in Players : step[p] = "looking" ~> (step[p] \in {"in", "full"} \/ made = Cardinality(RoomIds))
====
