# Back wriggle: cut (2026-12-18)

**Status:** Cut. The motion cannot be built without violating the design constraint that the cat group is never turned.

## Why cut

The back wriggle design offers two forms:
- **(a)** Wrapper node inside the group, rolled about torso centre, lowest point kept on ground
- **(b)** No wrapper, body scale and legs, side-tip to ~70°, not fully onto the back

The design notes: "Recommended: (a). If the spike finds no wrapper, **cut this motion** rather than building (b): without the picture of a cat on her back it is only a worse sunny roll."

Cat-sunny-roll (round 1) chose form (b), which works by:
1. Calculating pivot point using `catPivot(cat)` 
2. Rotating the group directly: `cat.rotation.z = rollAngleNow`
3. Adjusting group position to keep pivot on ground

However, the back wriggle has a stricter requirement than the sunny roll: **"the cat group is never turned"** (design section 2, line 118). The sunny roll's approach of rotating the group directly violates this constraint.

Since form (b) requires rotating the group, and the back wriggle design prohibits turning the group, form (b) is not viable for the back wriggle.

Form (a) with a wrapper node would be needed to rotate the cat without rotating the group. But round 1's implementation chose form (b), indicating a wrapper was not available for the shared form.

## What this means

- The back wriggle cannot be built as designed
- Form (b) would only be "a worse sunny roll" (smaller tip, no movement)
- Further design/implementation work on round 1's wrapper solution would be needed before the back wriggle can be revisited

## Recommendation

Revisit this after round 1 is fully implemented and decisions are made about wrapper availability across the motion set.
