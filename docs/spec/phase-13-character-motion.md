# Phase 13 — Character motion

Gate: a planted foot holds its world position while the upper body stays level and the weapon tracks aim exactly.

## Motion

- Feed rendered travel into the existing two-bone rig. Lock each supporting foot through stance, lift the other on an arc and release on discontinuities. Reverse through the current pose. Shorten crouched steps.
- Drive horizontal weight with critically damped springs. Hips lead the torso, head and arms. Let the robe and field gear follow. Keep breathing out of the walking cycle.
- Extend on takeoff, tuck asymmetrically and reach for the nearest exposed floor on descent. Compress by impact speed and settle into the requested stance. Report plants and landings for #67 without adding dust.
- Switch weapons immediately. Blend the grips and absorb each weapon’s kick in the arms and shoulder. Keep barrel angle and full-length aim independent of recoil and wall clipping.

## Reactions

Use the incoming impulse and health loss for a short flinch. Let a fallen character settle against the floor. Preserve hit flash and spawn effects. All changes stay in presentation.

## Verification

- Step through idle, walk, run, reversal, backpedal, crouch, jump, switches and every recoil in the Lab. Check both themes at 1x and in grayscale.
- Compare 60 and 144 Hz. Require less than 1 px planted drift, less than 0.5 px difference at matching times, constant walking hip and head height and unchanged muzzle aim.
- Alternate moving and combat with main. Allow at most 10% more median player update time for eight rigs.
