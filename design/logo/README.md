# Whisker Walk logo: five directions (2026-12-10)

The owner's brief: **playful and bold** (bright, bouncy letters, energy, a cat with personality, reads well tiny on a
phone), **cat and name together** (one piece; the cat alone becomes the app icon), **keep the cream tabby** (same cat,
same colours, much better drawn).

Open `index.html` in a browser (no script, no network) or look at `renders/index.png`. Every option has, in
`svg/<option>/`: `lockup-navy.svg`, `lockup-white.svg`, `header-navy.svg` and `header-white.svg` (one line, for the
web header), `icon-512.svg`, `icon-small.svg` (the same icon with fewer marks, for 16 to 48 px) and `splash.svg` (the
logo in a mock of the flat loading screen). PNGs of all of them are in `renders/` (`*-icon-32.png` and `*-icon-16.png`
are the real small sizes).

## What all five share

- **The cat.** One new drawing of the cream tabby, used in every option: cream `#f1e0c2` with a lighter muzzle,
  caramel tabby marks (`#c9975a`, a step darker than today's `#d8bd8f` so the stripes still show when small): the
  forehead "M", cheek stripes, pink inner ears `#e7a9a0`, cheek tufts, green eyes with highlights, pink nose, a little
  blush. A navy `#1c2431` outline around her is what makes cream hold up **on white** (today's flat cream face
  vanishes there). Expressions change per option: open and curious, a wink with her tongue out, a wave.
- **The letters.** Drawn, not typed: each letter is a hand-placed centre line stroked thick with round ends
  (`src/parts.mjs`, `GLYPHS`), then an outline and a drop shadow. Rounded, heavy, a single-storey "a" and an "l" with a
  tail so a young reader reads them easily; slight per-letter bounce (tilt and lift). No font is loaded, so the shape is
  the same on every machine, and nothing here is anyone else's typeface. Contrast on white comes from the navy outline
  (cream letters on white would be about 1.3:1 alone; with the outline every letter edge is navy on white or navy on
  cream).
- **Colours.** Only the game's own: cream, navy, the splash's sunny yellow `#f2c14e`, a brighter coral `#f2806a`
  (from the splash collar `#f0a58c`), pink, mint and sky for Paw Parade.
- **Built by script.** `node design/logo/src/build.mjs` writes every SVG and `index.html`; `node design/logo/src/render.mjs`
  writes the PNGs with the headless shell (`~/soak/chrome-headless-shell`, never the installed Chrome). The SVGs are plain
  paths, circles and strokes: easy to hand-edit, easy to move into `index.html` as inline markup the way the splash does.

## The five

### 1. Peekaboo
The cat peeks over the top of the name, both front paws hooked over the **e** and the **r**; "Whisker" over "Walk".
- **Does well:** the most "personality per square inch": she is clearly *doing* something, and peeking is a cat thing
  kids recognise. The icon (head and paws over a yellow ledge) is strong and reads at 32 px. Animates beautifully in the
  splash: she can pop up from behind the letters, or the walking cat can climb up and *become* the peeking cat.
- **Risk:** her head sits in the middle of the one-line header, which makes it taller than a plain name (about 1.4x),
  and at phone size her paws crowd the e and r a little. Two cats on the splash (the logo's and the player's walking one) unless the walking cat replaces her.

### 2. Tail Trail
The cat sits beside the name and her long striped tail sweeps under it as the underline, ending in a curl.
- **Does well:** the calmest and the most "brand-like"; the letters are never covered, so it is the most legible at every
  size. The tail underline is a lovely thing to animate (it draws itself, then flicks its curl). Yellow letters on navy are
  the loudest of the five.
- **Risk:** the icon is the whole sitting cat, which is the weakest at 32 px (she becomes a small upright blob; the face
  is only a third of the tile). Less "bouncy" than the others.

### 3. Paw Parade
Many-coloured bouncing letters, a paw print for the dot of the **i**, and the cat walking off the end of "Walk" with a
trail of prints.
- **Does well:** the most playful and the most "kids' game"; the walking cat *is* the splash (she walks in, the prints
  appear), so it ties the logo to "Walk" better than any other. The icon (her face and a waving paw with pink toe beans)
  matches splash ending 1 (the wave).
- **Risk:** six colours is busy and can look generic next to other children's apps; the side-view cat is small in the
  header. At 32 px the waving paw turns into a stub at the edge. A 3-D splash cat walking in beside a drawn walking cat
  doubles up.

### 4. Cat in the A
The name on a rainbow arch, and the **a** of Walk is the cat's own face (with the a's stem beside her).
- **Does well:** the icon is simply her face, full size: the clearest app icon and favicon of the five at 16 and 32 px.
  One clever, memorable idea; coral letters are warm and bright. The splash can bat the face-a itself, so it wobbles.
- **Risk:** a young reader may read "W-cat-lk" before "Walk" for a second; the face in the word is small in the header.
  The arch makes the full lockup wide and short (fine for a header, less for a square splash).

### 5. Sticker Pop
A chunky die-cut sticker (coral, white border, navy line) with the name stacked on it; the cat pops up behind its corner
with a wink and her tongue out, one paw on the edge.
- **Does well:** the boldest object; a sticker shape is one solid piece that works on any background (navy, white, a
  photo, the App Store) and prints well (real stickers for the kids). The wink and blep is the cheekiest face.
- **Risk:** the badge is a lot of coral for the loading screen and a little "label-like"; the header has to be a pill,
  which is tall for a web header. The cat is partly behind the badge, so she is smaller than in Peekaboo.

## Recommendation

**1. Peekaboo**, with two things borrowed: the **icon from option 4** for the favicon only (her plain face, which is the
clearest at 16 px), and the **tail underline from option 2** as an optional flourish on the home page.

Why: it does the most for the three words in the brief. It is **bold** (big cream letters, coral shadow), it is
**cat and name in one piece** (she is physically holding on to the letters), and it shows off the **cream tabby** with
personality at every size, including a strong 32 px icon (head and paws on the ledge). It also has the best story for
the splash: the walking cat arrives, hops up, and the last frame of the loading screen *is* the logo with her peeking
over it, which is also the natural place for the "bat a letter" ending (she bats the k right next to her).

Runner-up: **2. Tail Trail** if the owner wants the letters never touched, with the icon swapped for Peekaboo's.

## Questions for the owner

1. **Do the kids pick?** Show them `renders/index.png` (or the five large ones) and ask "which cat would you want on the
   game?" Their pick of the *cat pose* (peeking, sitting, walking, face-in-the-word, sticker) matters more than ours.
2. **Name: "Whisker Walk" or "Whisker Walk 2"?** The game's title and the splash say "Whisker Walk 2" (the splash cat
   bats the "2"). All five are drawn without it; a "2" in the same letters is ready (`GLYPHS[2]`) as a small badge if wanted.
3. **Letter colour:** cream with a coral shadow (Peekaboo), sunny yellow (Tail Trail), many colours (Paw Parade), or
   coral (Cat in the A)? Any of them can go on any option.
4. **Her eyes:** green (as drawn), the splash's dark eyes, or amber? And keep the cheeky expressions (wink, tongue)
   or keep her sweet and open-eyed?
5. **On the loading screen, one cat or two?** The 2-D and 3-D splashes have the *player's own* cat walk in under the
   logo. Keep the logo's cream tabby as well (brand mascot plus your cat), or let the logo go name-only there and let
   the player's cat do the peeking or batting?

## Notes

- The splash mock uses the flat splash's frame (`origin/splash-flat`, 500 x 450, green ground at 402) with this
  redrawn cat standing in place of the current splash cat, and the last letter tipped as if just batted. Each lockup
  draws its letters one group per letter, so any single letter (the k, the a, a "2") can be given an id and animated
  with the same CSS `wobble` the splash already has.
- iOS app icons should be exported full-bleed (no rounded corners: the system rounds them); the 512 tiles here are
  rounded for showing only.
- Nothing under `src/` or `public/` was changed.
