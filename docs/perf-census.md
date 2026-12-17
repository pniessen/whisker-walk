# Performance Census

Measured mesh, caster, triangle, material and texture cost for every area, with estimated draw calls and pixel fills per quality rung.

## How to read this

Three device readings are known:

- **Desktop (Docks, High).** 1,184 draw calls and 134,600 triangles at 120 fps.
- **iPhone (Neighborhood, High).** 297 draws, 217 of them (73%) in the shadow pass.
- **Old iPad (Gorge, lowest rung).** 58 to 139 draws and 67,000 to 83,000 triangles. The CPU takes 6.5 to 9.5 ms and the GPU wait 29 to 35 ms, already at 0.75 pixel ratio. So it is **limited by pixels (fill rate), not by draw calls or game logic**.

The old iPad's high point is **83,000 triangles** and roughly **40 ms frame time at fill-rate-bound workload**.

## Areas by cost (highest triangles first)

| Area | Triangles | Meshes | Casters | Materials | Textures | Transparent Meshes | Footprint (m) | Verdict |
|---|---|---|---|---|---|---|---|---|
| **The Old Docks** | 79586 | 528 | 518 | 528 | 24 | 5 | 232 | ⚠ Near |
| **The Fairground** | 71549 | 180 | 148 | 165 | 20 | 3 | 232 | ✓ Under |
| **The Old House** | 71254 | 383 | 260 | 81 | 8 | 153 | 516 | ✓ Under |
| **The Gorge** | 70216 | 63 | 45 | 62 | 10 | 2 | 252 | ✓ Under |
| **The Woods** | 69354 | 184 | 168 | 184 | 22 | 4 | 236 | ✓ Under |
| **The Pines and Swamp** | 68288 | 123 | 99 | 120 | 44 | 5 | 243 | ✓ Under |
| **The Moor** | 64865 | 88 | 68 | 87 | 30 | 4 | 236 | ✓ Under |
| **The River and Marshes** | 64101 | 172 | 154 | 171 | 38 | 6 | 240 | ✓ Under |
| **The Greenhouse** | 58685 | 72 | 18 | 72 | 8 | 18 | 232 | ✓ Under |
| **Appletree Farm** | 58145 | 258 | 224 | 258 | 21 | 3 | 232 | ✓ Under |
| **Treehouse Village** | 56653 | 6 | 2 | 5 | 0 | 1 | 160 | ✓ Under |
| **Lighthouse Point** | 53301 | 61 | 34 | 43 | 10 | 6 | 1400 | ✓ Under |
| **The Jungle Lodge** | 51641 | 8 | 3 | 4 | 0 | 0 | 160 | ✓ Under |
| **Snowville** | 46627 | 6 | 2 | 3 | 0 | 0 | 223 | ✓ Under |
| **The Market Square** | 45512 | 147 | 37 | 55 | 6 | 2 | 186 | ✓ Under |
| **Cozy Neighborhood** | 43114 | 325 | 313 | 325 | 11 | 2 | 232 | ✓ Under |
| **The Rooftops** | 41185 | 123 | 70 | 39 | 9 | 6 | 400 | ✓ Under |
| **City Park** | 35409 | 188 | 177 | 188 | 13 | 7 | 232 | ✓ Under |
| **Seaside** | 34207 | 73 | 66 | 73 | 13 | 0 | 252 | ✓ Under |
| **The Crystal Cave** | 20314 | 13 | 1 | 13 | 0 | 0 | 130 | ✓ Under |
| **The Moon** | 14270 | 16 | 4 | 13 | 1 | 3 | 130 | ✓ Under |

## Rung estimates (draws and pixels at three resolutions)

Rung 0–2 are "High" tier; 3–5 are "Low"; 6 is 30 fps cap; 7 is "Bare".

### The Old Docks

| Rung | Label | Draws | 1024×768 px | 2532×1170 px | 1920×1080 px |
|---|---|---|---|---|---|
| 0 | HIGH | 1046 | 3145728 | 11849760 | 8294400 |
| 1 | RUNG1 | 1046 | 1769472 | 6665490 | 4665600 |
| 2 | RUNG2 | 1046 | 786432 | 2962440 | 2073600 |
| 3 | LOW | 1046 | 1769472 | 6665490 | 4665600 |
| 4 | SHADOW_LIGHT | 735 | 786432 | 2962440 | 2073600 |
| 5 | LITE | 528 | 786432 | 2962440 | 2073600 |
| 6 | CAP | 528 | 786432 | 2962440 | 2073600 |
| 7 | BARE | 528 | 442368 | 1667322 | 1166400 |

### The Fairground

| Rung | Label | Draws | 1024×768 px | 2532×1170 px | 1920×1080 px |
|---|---|---|---|---|---|
| 0 | HIGH | 328 | 3145728 | 11849760 | 8294400 |
| 1 | RUNG1 | 328 | 1769472 | 6665490 | 4665600 |
| 2 | RUNG2 | 328 | 786432 | 2962440 | 2073600 |
| 3 | LOW | 328 | 1769472 | 6665490 | 4665600 |
| 4 | SHADOW_LIGHT | 239 | 786432 | 2962440 | 2073600 |
| 5 | LITE | 180 | 786432 | 2962440 | 2073600 |
| 6 | CAP | 180 | 786432 | 2962440 | 2073600 |
| 7 | BARE | 180 | 442368 | 1667322 | 1166400 |

### The Old House

| Rung | Label | Draws | 1024×768 px | 2532×1170 px | 1920×1080 px |
|---|---|---|---|---|---|
| 0 | HIGH | 643 | 3145728 | 11849760 | 8294400 |
| 1 | RUNG1 | 643 | 1769472 | 6665490 | 4665600 |
| 2 | RUNG2 | 643 | 786432 | 2962440 | 2073600 |
| 3 | LOW | 643 | 1769472 | 6665490 | 4665600 |
| 4 | SHADOW_LIGHT | 487 | 786432 | 2962440 | 2073600 |
| 5 | LITE | 383 | 786432 | 2962440 | 2073600 |
| 6 | CAP | 383 | 786432 | 2962440 | 2073600 |
| 7 | BARE | 383 | 442368 | 1667322 | 1166400 |

### The Gorge

| Rung | Label | Draws | 1024×768 px | 2532×1170 px | 1920×1080 px |
|---|---|---|---|---|---|
| 0 | HIGH | 108 | 3145728 | 11849760 | 8294400 |
| 1 | RUNG1 | 108 | 1769472 | 6665490 | 4665600 |
| 2 | RUNG2 | 108 | 786432 | 2962440 | 2073600 |
| 3 | LOW | 108 | 1769472 | 6665490 | 4665600 |
| 4 | SHADOW_LIGHT | 81 | 786432 | 2962440 | 2073600 |
| 5 | LITE | 63 | 786432 | 2962440 | 2073600 |
| 6 | CAP | 63 | 786432 | 2962440 | 2073600 |
| 7 | BARE | 63 | 442368 | 1667322 | 1166400 |

### The Woods

| Rung | Label | Draws | 1024×768 px | 2532×1170 px | 1920×1080 px |
|---|---|---|---|---|---|
| 0 | HIGH | 352 | 3145728 | 11849760 | 8294400 |
| 1 | RUNG1 | 352 | 1769472 | 6665490 | 4665600 |
| 2 | RUNG2 | 352 | 786432 | 2962440 | 2073600 |
| 3 | LOW | 352 | 1769472 | 6665490 | 4665600 |
| 4 | SHADOW_LIGHT | 251 | 786432 | 2962440 | 2073600 |
| 5 | LITE | 184 | 786432 | 2962440 | 2073600 |
| 6 | CAP | 184 | 786432 | 2962440 | 2073600 |
| 7 | BARE | 184 | 442368 | 1667322 | 1166400 |

### The Pines and Swamp

| Rung | Label | Draws | 1024×768 px | 2532×1170 px | 1920×1080 px |
|---|---|---|---|---|---|
| 0 | HIGH | 222 | 3145728 | 11849760 | 8294400 |
| 1 | RUNG1 | 222 | 1769472 | 6665490 | 4665600 |
| 2 | RUNG2 | 222 | 786432 | 2962440 | 2073600 |
| 3 | LOW | 222 | 1769472 | 6665490 | 4665600 |
| 4 | SHADOW_LIGHT | 162 | 786432 | 2962440 | 2073600 |
| 5 | LITE | 123 | 786432 | 2962440 | 2073600 |
| 6 | CAP | 123 | 786432 | 2962440 | 2073600 |
| 7 | BARE | 123 | 442368 | 1667322 | 1166400 |

### The Moor

| Rung | Label | Draws | 1024×768 px | 2532×1170 px | 1920×1080 px |
|---|---|---|---|---|---|
| 0 | HIGH | 156 | 3145728 | 11849760 | 8294400 |
| 1 | RUNG1 | 156 | 1769472 | 6665490 | 4665600 |
| 2 | RUNG2 | 156 | 786432 | 2962440 | 2073600 |
| 3 | LOW | 156 | 1769472 | 6665490 | 4665600 |
| 4 | SHADOW_LIGHT | 115 | 786432 | 2962440 | 2073600 |
| 5 | LITE | 88 | 786432 | 2962440 | 2073600 |
| 6 | CAP | 88 | 786432 | 2962440 | 2073600 |
| 7 | BARE | 88 | 442368 | 1667322 | 1166400 |

### The River and Marshes

| Rung | Label | Draws | 1024×768 px | 2532×1170 px | 1920×1080 px |
|---|---|---|---|---|---|
| 0 | HIGH | 326 | 3145728 | 11849760 | 8294400 |
| 1 | RUNG1 | 326 | 1769472 | 6665490 | 4665600 |
| 2 | RUNG2 | 326 | 786432 | 2962440 | 2073600 |
| 3 | LOW | 326 | 1769472 | 6665490 | 4665600 |
| 4 | SHADOW_LIGHT | 233 | 786432 | 2962440 | 2073600 |
| 5 | LITE | 172 | 786432 | 2962440 | 2073600 |
| 6 | CAP | 172 | 786432 | 2962440 | 2073600 |
| 7 | BARE | 172 | 442368 | 1667322 | 1166400 |

