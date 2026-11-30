# tools/verify

Throwaway visual-check pages (`verify-*.html`, `*-beauty*.html`) that draw a real area or feature through the
real renderer so a change can be looked at, not just tested. Run one with `npm run dev` and open
`/tools/verify/<page>.html`; `scripts/record-page.mjs` can capture pictures or a film from it.

## Pictures are not kept in git

The pictures these pages produce (contact sheets, before/after shots, films) used to be committed: about 990
files, 594 MB. They are no longer tracked, and new ones are ignored (`.gitignore`). Write captures anywhere
under this folder (for example `<page>-pics/`); they stay on your disk and out of the repository.

The old pictures are not lost: they are in git history. The last commit that still has them is
`c0a8d94a`. To get them back:

    git checkout c0a8d94a -- tools/verify          # all of them, into the working tree
    git show c0a8d94a:tools/verify/<path>.png > out.png   # one picture

`docs/pictures/` (63 files, 11 MB) is still tracked, because the docs link to it.
If a picture is the sign-off record for a feature, attach it to the pull request or the release instead.
