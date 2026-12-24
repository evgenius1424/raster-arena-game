---- MODULE Inputs ----
EXTENDS Integers, Sequences
CONSTANTS Presses, Patience, Window, Bugs
VARIABLES pressed, heard, queue, consumed, live, misses, spare, window, played
vars == <<pressed, heard, queue, consumed, live, misses, spare, window, played>>
stream == <<queue, consumed, live, misses, spare, window, played>>

Plenty == 99
Least(a, b) == IF a < b THEN a ELSE b
Chosen(inputs) == SelectSeq(inputs, LAMBDA choice : choice # 0)

Init ==
    /\ pressed = <<>> /\ heard = 0 /\ queue = <<>> /\ consumed = 0 /\ live = FALSE
    /\ misses = 0 /\ spare = Plenty /\ window = 0 /\ played = <<>>

Press ==
    /\ Len(pressed) < Presses
    /\ \E choice \in {0, Len(pressed) + 1} : pressed' = Append(pressed, choice)
    /\ UNCHANGED <<heard, stream>>
Receive ==
    \E first \in 1..heard + 1, last \in 1..Len(pressed) :
        LET newest == consumed + Len(queue)
        IN /\ first <= newest + 1 /\ last > newest
           /\ queue' = queue \o SubSeq(pressed, newest + 1, last)
           /\ UNCHANGED <<pressed, heard, consumed, live, misses, spare, window, played>>
Hear ==
    /\ heard' \in heard + 1..consumed
    /\ UNCHANGED <<pressed, stream>>

Resume ==
    LET newest == Len(queue)
        choices == Chosen(SubSeq(queue, 1, newest - 1))
        kept == IF "stall" \in Bugs THEN <<queue[newest]>> ELSE Append(choices, queue[newest])
    IN IF queue = <<>> THEN UNCHANGED stream
       ELSE /\ queue' = kept /\ consumed' = consumed + newest - Len(kept)
            /\ live' = TRUE /\ misses' = 0 /\ spare' = Plenty /\ window' = 0
            /\ UNCHANGED played
Wait ==
    /\ misses' = misses + 1 /\ live' = (misses' < Patience)
    /\ spare' = Plenty /\ window' = 0
    /\ UNCHANGED <<queue, consumed, played>>

RECURSIVE Merged(_, _)
Merged(count, extra) ==
    IF extra = 0 \/ count = Len(queue) THEN count
    ELSE IF Len(Chosen(SubSeq(queue, 1, count + 1))) > 1 /\ "merge" \notin Bugs THEN count
    ELSE Merged(count + 1, extra - 1)
Play ==
    LET left == Least(spare, Len(queue) - 1)
        full == window + 1 >= Window
        extra == IF full /\ left > 1 THEN left \div 2 ELSE 0
        count == Merged(1, extra)
        choices == Chosen(SubSeq(queue, 1, count))
    IN /\ queue' = SubSeq(queue, count + 1, Len(queue)) /\ consumed' = consumed + count
       /\ spare' = (IF full THEN Plenty ELSE left) /\ window' = (IF full THEN 0 ELSE window + 1)
       /\ misses' = 0 /\ UNCHANGED live
       /\ played' = played \o (IF choices = <<>> THEN <<>> ELSE <<choices[Len(choices)]>>)
Tick ==
    /\ IF ~live THEN Resume ELSE IF queue = <<>> THEN Wait ELSE Play
    /\ UNCHANGED <<pressed, heard>>

Next == Press \/ Receive \/ Hear \/ Tick
Spec == Init /\ [][Next]_vars

NothingAhead == heard <= consumed /\ consumed + Len(queue) <= Len(pressed)
EveryChoiceIsPlayedOnceInOrder ==
    played \o Chosen(queue) = Chosen(SubSeq(pressed, 1, consumed + Len(queue)))
SilenceLetsGo == misses < Patience \/ ~live
NeverRewinds == [][consumed' >= consumed /\ heard' >= heard]_vars
====
