# Switching on the shared colony

The shared colony keeps the stray cats both players have fed in one place online, so each of them sees the other's progress. That needs a few new tables in the game's Supabase database, and this page is how to add them. It takes about five minutes.

> **Newer files, and the order.** This page only covers the colony file and the v7, v8 and v9 files. The database has had more files since (`docs/supabase-v10-limits.sql` to `docs/supabase-v17-report-retention.sql`). The list of every file, in the order to run it, is [`supabase/README.md`](../supabase/README.md) (the copies in `supabase/migrations/` are the source of truth). On a database that already has the v10 limits file, running the colony, v8 or v9 file again puts back older, weaker versions of six functions, so run the v10 file again straight after. A brand-new project should follow `supabase/README.md`, not this page.

## 1. Why this is needed

The game can't create its own database tables, so you run one file once and the colony can then be shared between the two devices.

## 2. Run the setup file

1. Open your project at [supabase.com](https://supabase.com) and sign in.
2. In the left sidebar, click **SQL Editor**, then **New query**.
3. Open `docs/supabase-colony.sql` from this project, copy **the whole file**, and paste it into the editor.
4. Click **Run**. You should see "Success. No rows returned".

It's safe to run the file again, for example if you aren't sure the first run finished. Re-running keeps the existing colony data. It doesn't touch the tables the game already uses (saves, profiles and friendships).

If you see the error "**Run docs/supabase-setup.sql first**", the game's original setup file hasn't been run on this project yet, and nothing was changed. Run `docs/supabase-setup.sql` the same way, then run this file again.

Then run the security fix in section 7 as well, if you haven't already. It takes a minute.

## 3. Check it worked

1. Click **Table Editor** in the left sidebar. Six new tables should be listed: `colonies`, `colony_members`, `colony_invites`, `colony_cats`, `colony_feeds` and `colony_trades`. They will be empty, and that's expected.
2. Click **Database**, then **Functions**. Nine new functions should be listed:
   `colony_invite_open`, `colony_invite_join`, `colony_invite_answer`, `colony_sync`, `colony_feed`, `colony_dress`, `colony_trade_offer`, `colony_trade_answer` and `colony_trade_cancel`.
   You'll also see a tenth function, `colony_authed`. It's a helper the other nine use, and the game can't call it directly.

## 4. Two-device test checklist

Use two devices (or two browsers), one for each child, each with its own pet name set in **Social**.

1. **Pair.** On device A, open the **🐈 Colony** tab and tap **Get a sharing code**. On device B, type that code under **Got a code?** and tap **Join**. Device A asks "… wants to share your colony. Is that them?" Tap **Yes, share!** Both devices should then say "Shared with …".
2. **Feed the same cat from both.** On a walk on device A, touch noses with a stray and feed it. Then do the same with the same cat on device B. The cat's bar in the Colony tab should show both of them: "you fed 1 · … fed 1".
3. **"While you were out".** Close the game on device A. Feed a cat on device B, then reopen the game on A. A "While you were out 🐾" card should say what B did.
4. **Walk together.** With both devices on the home screen, tap **🐾 Walk with …** in Social on either one. Both should end up on the same walk without typing a code.
5. **Trade.** On device A, offer one of your accessories for one of B's (you can't trade the bell or the bandana). Accept on device B. After a moment each device should have the other's item.

## 5. How to unpair

The game itself has no "unpair" button, because nobody should lose the colony by accident. If you need to undo a pairing (for example, the wrong two players got paired), you can do it here.

1. **Find the player id.** In the game, each child's **friend code** in Social looks like `CAT-3FA85F64`. The 8 characters after `CAT-` are the start of that player's id. In **SQL Editor**, run this query with your code's 8 characters:

   ```sql
   select player_id, pet_name from profiles where player_id like lower('3FA85F64') || '%';
   ```

   It shows the full player id (something like `3fa85f64-5717-4562-b3fc-2c963f66afa6`) and the pet name, so you can check it's the right child.

2. **Unpair that player.** Run this, with the full player id pasted between the quotes:

   ```sql
   delete from colony_members where player_id = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
   ```

   To separate the two children completely, run it once for each of them. After that, both can pair again from the Colony tab.

What happens to the cats depends on how many players you removed:

- **Only one removed.** The other child keeps the colony and its cats on the server. Their Colony tab offers **Get a sharing code** again. When a new partner types that code in and the child taps **Yes, share!**, the new partner joins that same colony, cats and all. The child who stays must be the one who *gets* the code: a player who still has a colony can't join someone else's. If both children want a clean start, remove both.
- **Both removed.** Their next pairing starts a fresh, empty colony on the server. The old colony's cats stay in the tables, but nobody is linked to them any more.

Either way, the removed player's old feeds and trades stay in the colony's history. Their feeds still count on the cats' bars. A trade offer that was waiting, made by that player or to them, can no longer be accepted, but it still shows as open. To cancel it, run this in **SQL Editor** with the same player id in both places:

```sql
update colony_trades set status = 'cancelled', decided_at = now()
 where status = 'offered'
   and (from_id = '3fa85f64-5717-4562-b3fc-2c963f66afa6' or to_id = '3fa85f64-5717-4562-b3fc-2c963f66afa6');
```

## 6. Before you run the file

Nothing breaks if the file hasn't been run yet. Each device keeps its own colony, just for that player. The Colony tab says **"Colony sharing isn't switched on yet."** Everything else in the game works as usual. Once you run the file, sharing turns on the next time the game opens.

If both children played before you ran the file, each has a colony of their own. A child playing alone can have at most 12 cats in their colony; after that the game won't let them start feeding a new cat. A shared colony has room for 24, which is exactly two of those. So when the children pair, the two colonies join into one, and every cat from both stays, on both devices. Nothing is removed to make room for this limit: a child left on their own with more than 12 cats (for example after you unpair them) keeps every cat and can keep feeding them, and just can't start a new one.

## 7. Run the hardening file

`docs/supabase-v8-hardening.sql` closes several holes in the original setup: it refuses requests that come with no secret, caps how big a save or profile can be, checks cat names and breeds on the server, checks friend greets, slows down guessing of save codes, and adds narrower functions for looking up profiles and friends. It includes everything the older `docs/supabase-v7-secret-fix.sql` did.

1. In **SQL Editor**, click **New query**.
2. Open `docs/supabase-v8-hardening.sql`, copy **the whole file**, paste it in, and click **Run**. You should see "Success. No rows returned". It's safe to run again, and safe to run before the newest game build is on any device.
3. Run the check queries at the end of the file to confirm it worked.
4. **Step B waits.** The file ends with a block marked STEP B, commented out. It turns off public reading of the profiles and friendships tables. Run it only after every device has the newest build (the website reloaded, the iOS app refreshed); a device on an older build would lose its friends list and other cats' names.

**Don't run `docs/supabase-v7-secret-fix.sql` any more.** It is kept only as history; running it after the hardening file puts weaker versions of three functions back. For a brand-new project, `docs/supabase-setup.sql` already contains the hardened functions, so run that and then `docs/supabase-colony.sql`. Don't re-run `docs/supabase-setup.sql` on the live project before Step B.

## 8. Run the delete file

`docs/supabase-v9-delete.sql` switches on **Delete my online data**, the button at the bottom of the game's **Cloud save** sheet. With it a grown-up can delete, from the device itself, what that device put online: its cloud save and photo album (if it is linked to a save code), its cat profile, its friends and its colony sharing. Until you run the file the button says "Deleting isn't switched on yet. Nothing was deleted." and changes nothing.

1. Run `docs/supabase-v9-delete.sql` the same way: **New query**, paste **the whole file**, **Run**. It's safe to run again, and safe to run before the newest game build is on any device. It needs the hardening file (section 7) first; if that is missing it stops with "Run docs/supabase-v8-hardening.sql first" and changes nothing.
2. Run the check queries at the end of the file.

What a delete does to the other child: if the two were sharing a colony, the other child keeps it, with every cat, and their Colony tab offers **Get a sharing code** again, just as after an unpair (section 5). Trade offers that were still waiting between them are cancelled. A brand-new project doesn't need this file: `docs/supabase-setup.sql` and `docs/supabase-colony.sql` already contain both functions. To undo it, run the rollback lines at the end of the file.

## 9. Keep each child on their own device

The game recognises each child by an id that belongs to the device (the browser on it), not to the save. The colony, though, travels inside the save. So if a child moves their save to a different device with **Load from cloud**, the new device has a different id, and there:

- The colony comes unlinked, and the Colony tab offers a sharing code again.
- The cats that child found and fed before the move look as if someone else found them, and the child can't dress them. That stays so, even after pairing again.

Nothing is lost. Every cat, feed and tamed cat stays in the colony, on the server and in the save.

**To avoid it, pair each child from the device they actually play on, and keep playing there.** Use **Load from cloud** only to rescue a save from a lost or broken device.

If a child has moved anyway, you can link the new device back to the colony:

1. Unpair the **old** device's player id, as in section 5. Its friend code is the one shown in **Social** on the old device. If that device is gone, look up the partner's player id the same way: the old id is the other `colony_members` row with the same `colony_id`.
2. On the partner's device, tap **Get a sharing code**, and type it in on the new device. The partner who stayed must be the one who gets the code.
