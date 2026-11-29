# Supabase scripts

The SQL files in this folder (`docs/supabase-*.sql`) are the originals and are
referenced by path from code and workflows. For apply order, what each file
does, what the public key may do, and the keep-alive job's dependency, see
[`supabase/README.md`](../supabase/README.md). Reviewable copies in apply order
are in `supabase/migrations/`. `test/supabase-schema.test.js` checks them.
