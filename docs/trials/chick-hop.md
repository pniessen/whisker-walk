# Trial: the Farm story's hopping chick (not for merging)

Question: can the new big piece of "Appletree Farm: The Last Egg" work, a chick that comes when called, hops up a
chain of steps and shows why it will not come? Dev builds only: `npm run dev`, then `?chicktry=1` (`&chickscale=N`).

## Pass/fail criteria (written before any prototype code)

| | Question | Passes when |
|---|---|---|
| C1 | Reads from the follow camera | Default zoom and pitch, calling from 1.5 to 4 m, at 1024x768: the chick is at least 24 px tall, not hidden by the cat or a prop, and hop, flap-down, water, fence and "can't find her" can each be told apart in frame strips. |
| C2 | A child can steer it | With the game's real jump rule (`bestPerch`), the cat can land on every step of the intended chain on purpose: from where she stands on the step before, one press lands on the next one, not another. |
| C3 | It never gets stuck | Over every reachable (chick place, cat place) pair: the chick can always be brought to the top and back down; it never ends inside a solid thing; every call gets a visible answer. |
| C4 | The puzzle is a puzzle | The top is reachable, at least one start is a dead end, and at least one step refuses as too tall. |
| C5 | Cost | One new animal mesh (110 of 110), props under 1,500 triangles, nothing in the production build, repository gates green. |
| C6 | A 9-year-old | Cannot be tested here (no child). Proxy only: presses needed for the chain, and whether the reason shows within 1.5 s of the call. |

C1, C2 or C3 failing means "change". C1 and C3 failing with no cheap fix means "drop".
