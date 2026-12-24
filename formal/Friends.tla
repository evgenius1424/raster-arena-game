---- MODULE Friends ----
EXTENDS Integers, FiniteSets
CONSTANTS Guests, Troubles, Bugs
VARIABLES place, blocked, troubles, mail
vars == <<place, blocked, troubles, mail>>

Host == 0
Everyone == Guests \cup {Host}
Fixed == "strand" \notin Bugs
Cares(p, kind) ==
    CASE kind = "offer" -> place[p] \in {"up", "server"}
      [] kind = "hosting" -> place[p] = "server"
      [] kind = "moved" -> place[p] \in {"up", "trying"}
      [] kind = "answer" -> place[p] = "trying"
Send(boxes, from, to, kind) ==
    [p \in Everyone |-> IF p \in to \ {from} /\ Cares(p, kind) THEN boxes[p] \cup {<<kind, from>>} ELSE boxes[p]]
WithoutAnswers == [p \in Everyone |-> {letter \in mail[p] : letter[1] # "answer"}]
Alone == IF Fixed THEN "trying" ELSE "server"
Unhosted == [p \in Everyone |-> IF place[p] = "host" THEN Alone ELSE place[p]]

Init ==
    /\ place = [p \in Everyone |-> IF p = Host THEN "loading" ELSE "away"]
    /\ blocked \in SUBSET Guests /\ troubles = 0
    /\ mail = [p \in Everyone |-> {}]

Trouble == troubles < Troubles /\ troubles' = troubles + 1 /\ UNCHANGED blocked
Stop(where) ==
    /\ Trouble /\ place[Host] = "up"
    /\ place' = [Unhosted EXCEPT ![Host] = where] /\ mail' = [WithoutAnswers EXCEPT ![Host] = {}]
Drop(g) ==
    /\ Trouble /\ place[g] = "host" /\ place' = [place EXCEPT ![g] = Alone] /\ UNCHANGED mail

Quiet == UNCHANGED <<blocked, troubles>>
Serve ==
    /\ Quiet /\ place[Host] = "loading" /\ place' = [place EXCEPT ![Host] = "up"]
    /\ mail' = Send(mail, Host, Everyone, "hosting")
Open(g) ==
    /\ Quiet /\ place[g] = "away" /\ place' = [place EXCEPT ![g] = "trying"] /\ UNCHANGED mail
Offer(g) ==
    /\ Quiet /\ place[g] = "trying" /\ mail' = Send(mail, g, Everyone, "offer") /\ UNCHANGED place
Move(p, boxes) ==
    /\ mail' = LET sent == IF Fixed THEN Send(boxes, p, Everyone, "moved") ELSE boxes
               IN [sent EXCEPT ![p] = {}]
    /\ place' = [(IF p = Host THEN Unhosted ELSE place) EXCEPT ![p] = "server"]
GiveUp(g) == Quiet /\ place[g] = "trying" /\ Move(g, mail)

Read(p) == Quiet /\ \E letter \in mail[p] :
    LET kind == letter[1]
        from == letter[2]
        rest == [mail EXCEPT ![p] = @ \ {letter}]
        reply(text) == mail' = Send(rest, p, {from}, text) /\ UNCHANGED place
    IN CASE kind = "moved" /\ place[p] = "up" -> Move(p, [q \in Everyone |-> WithoutAnswers[q] \ {letter}])
         [] kind = "moved" /\ place[p] = "trying" -> Move(p, rest)
         [] kind \in {"offer", "hosting"} /\ place[p] = "server" /\ Fixed -> reply("moved")
         [] kind = "offer" /\ place[p] = "up" -> reply("answer")
         [] kind = "answer" /\ place[p] = "trying" /\ p \notin blocked ->
                mail' = [mail EXCEPT ![p] = {}] /\ place' = [place EXCEPT ![p] = "host"]
         [] OTHER -> mail' = rest /\ UNCHANGED place

Next ==
    \/ Stop("loading") \/ Stop("gone") \/ Serve
    \/ \E g \in Guests : Drop(g) \/ Open(g) \/ Offer(g) \/ GiveUp(g)
    \/ \E p \in Everyone : Read(p)
Spec ==
    /\ Init /\ [][Next]_vars /\ WF_vars(Serve) /\ \A p \in Everyone : WF_vars(Read(p))
    /\ \A g \in Guests : WF_vars(Open(g)) /\ WF_vars(GiveUp(g))

Connected == \A g \in Guests : place[g] = "host" => place[Host] = "up"
Together ==
    \/ place[Host] = "up" /\ \A g \in Guests : place[g] = "host"
    \/ place[Host] \in {"server", "gone"} /\ \A g \in Guests : place[g] = "server"
EndUpTogether == <>[]Together
====
