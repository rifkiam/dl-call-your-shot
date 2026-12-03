# Call Your Shot prototype

A rough, working prototype for the Night Shift audience-prediction concept. It includes an operator desk, a guest voting page, an OBS-style overlay, and Supabase-backed round/vote handling.

> **Competition note:** the published Night Shift rules restrict AI assistance to code and prohibit AI-generated UI/assets/art. Treat these prototype pages as disposable reference only. Replace their visual UI with a human-created design before submitting, or ask the organizers to clarify the rule first.

## Run it locally

1. Install Node.js, then run `npm install` in this folder.
2. In the Supabase dashboard, open **SQL Editor**, paste and run [`supabase/schema.sql`](supabase/schema.sql).
3. Copy `.env.example` to `.env.local`. In the copied file, replace the example values:

   - In your Supabase project, click **Connect** and copy the **Project URL**. Paste it into both `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_URL`.
   - In **Project Settings → API Keys → Publishable and secret API keys**, copy the `sb_publishable_...` key into `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Despite the variable's older `ANON` name, the current publishable key is the right browser key. It supports read-only Realtime subscriptions here.
   - On that same API Keys page, copy the `sb_secret_...` key into `SUPABASE_SERVICE_ROLE_KEY`. This is the server-only key used by API routes; **never expose it in a `NEXT_PUBLIC_` variable or commit it**.
   - Make up a private operator PIN and put it in `CALL_YOUR_SHOT_OPERATOR_PIN`. This value comes from you, not from Supabase.

   If your project only shows the older `anon` and `service_role` keys, those values work in the corresponding key slots too. Supabase's [API keys guide](https://supabase.com/docs/guides/getting-started/api-keys) explains the current and legacy names.

   From the dashboard user's point of view: open the project, use **Connect** for the URL, then go to **Project Settings → API Keys** for the two keys. The URL goes into both URL lines, the publishable key goes in the `NEXT_PUBLIC_...ANON_KEY` line, the secret key goes in the server `...SERVICE_ROLE_KEY` line, and your own PIN goes in the final line.

4. Start the app with `npm run dev` and open `http://localhost:3000`.

Use the seeded `night-shift-demo` event. Open the operator page in one browser, the viewer page on another, and the overlay in a separate tab. The viewer and overlay also poll as a fallback if Realtime has not been configured yet.

## Current behavior

- Operator opens a question with two choices and records the desk pick.
- Guests vote without an account; a browser-generated ID prevents a second vote from the same browser for a round.
- Votes are accepted only while the round is open. Counts are kept private until the operator locks the round.
- Operator records the outcome and reveals the crowd/desk comparison.
- The overlay is a transparent-style browser source view; the QR treatment is a prototype placeholder, with a join link beside it.

Guest IDs are pseudonymous and browser-local, not strong identity verification. Clearing browser storage or changing devices can create a new guest ID. This is suitable for a low-stakes audience activity, not a prize or money system.

## Routes

- `/` — role chooser
- `/operator?slug=night-shift-demo` — host controls
- `/play?slug=night-shift-demo` — spectator voting
- `/overlay?slug=night-shift-demo` — broadcast view

The server API handles vote submission and operator actions using the service-role key. Browser pages only subscribe to public event/round rows; the `votes` table has no public read policy.
