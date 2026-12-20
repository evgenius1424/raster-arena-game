---- MODULE Session ----
EXTENDS Naturals
CONSTANT Case
VARIABLES links, full, earned, lost
actor == links[1]
directory == links[2]
socket == links[3]
Init == /\ links = <<0,0,0>> /\ full = FALSE /\ earned = FALSE /\ lost = FALSE
Join(r) ==
    /\ UNCHANGED full
    /\ IF r = 2 /\ full /\ socket # 2
       THEN /\ IF Case = "Reject" THEN links' = <<0,0,socket>> ELSE UNCHANGED links
            /\ UNCHANGED <<earned,lost>>
       ELSE /\ links' = <<r,r,r>>
            /\ lost' = (Case = "Repeat" /\ socket = r /\ earned)
            /\ earned' = (socket = r /\ earned /\ ~lost')
Prune ==
    /\ actor # 0
    /\ links' = IF Case = "Prune" THEN <<0,directory,socket>> ELSE <<0,0,0>>
    /\ earned' = FALSE /\ UNCHANGED <<full,lost>>
Next == \/ \E r \in 1..2 : Join(r)
        \/ Prune
        \/ /\ links' = <<0,0,0>> /\ earned' = FALSE /\ UNCHANGED <<full,lost>>
        \/ /\ actor # 0 /\ earned' = TRUE /\ UNCHANGED <<links,full,lost>>
        \/ /\ socket # 2 /\ full' = ~full /\ UNCHANGED <<links,earned,lost>>
Agreement == actor = socket /\ actor = directory
Preserve == ~lost
====
