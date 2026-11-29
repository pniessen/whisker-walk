# Security

Whisker Walk is a children's game run by one person (a parent). If you find a way to read or change someone else's
data, to put a script on a page, or to break the game for other players, please tell me **privately** first.

## How to report

Use GitHub's private reporting: **Security tab > Report a vulnerability** on this repository. Please do not open a public
issue for a vulnerability, and please do not put the details in a pull request.

Include what you found, how to reproduce it, and which part of the game or backend it touches. I will answer as soon as
I can; this is one person, so allow a few days. Nobody is paid to run this and there is no bug bounty, but I will say
thank you and credit you if you would like.

## What is in scope

- The game (the website at https://pniessen.github.io/whisker-walk/ and the iOS app): script injection, anything a
  player's text (cat names, chat phrases, shared-colony names) can do to another player's page.
- The online backend: reading or changing another player's cloud save, profile, friend links or colony without their
  secret; getting around the rate limits; reading the reports tables.
- The build and deploy pipeline: secrets or a private edition leaking into the public site.

## What is not a vulnerability

- **The Supabase URL and the "anon" key in the website's code.** They are public by design: the browser needs them. The
  database is locked down so the anon key can do only what the game needs (see `supabase/README.md` and the schema
  test). A report that the anon key is visible will be closed.
- Missing `frame-ancestors` / clickjacking headers: GitHub Pages cannot set response headers. (`docs/csp.md`.)
- Findings that need a rooted device, or physical access to a child's tablet.

## What I already do

- A Content-Security-Policy (`docs/csp.md`), an audit of how player text reaches the page (`docs/security-audit.md`) and
  an automated check that keeps it that way (`docs/htmlsink-check.md`).
- Row level security on every table and a test over the database scripts (`supabase/`).
- Dependabot for dependency updates and CodeQL for code scanning (`docs/security-settings.md`).
