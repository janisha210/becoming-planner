# Becoming

[Open the live planner](https://becoming-janisha.vercel.app/) or [try the demo without an account](https://becoming-janisha.vercel.app/?demo=1). The demo uses sample data held in memory, so nothing is saved and no account data is touched.

A student planner that turns available time, energy and unfinished work into a manageable daily list. Choose the categories you care about, rename them and adjust the plan as your routine changes.

## A day in Becoming

1. Choose a time budget and energy level. The planner keeps completed and manually added work when rebuilding the list.
2. Switch between a list and a board, start a focus timer or open a reading suggestion.
3. Set class days, commute time and workout duration. Record money as it arrives, reserve routine costs and name two savings funds.
4. Leave a note or a next step for tomorrow.

<img src="docs/1280.jpg" alt="Desktop dashboard showing an example plan for Sam" width="900">

<details>
<summary>Mobile dashboard</summary>

<img src="docs/390.jpg" alt="Phone layout of the example workspace" width="320">

Both screenshots use synthetic data.

</details>

## How it works

| Component | Responsibility |
| --- | --- |
| Browser · vanilla JavaScript | Renders the responsive interface, builds the daily plan and keeps a per-account device cache. |
| Recommendation model | Fits regularized logistic regression locally on recent task history. Completion estimates influence ranking alongside recency and time constraints. No ChatGPT account is required. |
| Vercel function | Verifies the Supabase session, derives the owner from it and checks the workspace revision on updates. |
| Supabase Postgres | Stores workspace documents behind owner-scoped row-level security. The client merges concurrent edits and retries revision conflicts. |

## Run your own instance

1. Create a Supabase project and run [the workspace schema](supabase/schema.sql) in its SQL editor.
2. Configure the site URL and permitted redirects under Authentication. For Google login, configure the Google provider in Supabase using the callback URL shown there.
3. Import this repository into Vercel. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. Use only the publishable key in this configuration. The browser receives both values.
4. Deploy using [vercel.json](vercel.json). For local development, run `vercel dev` with the same variables. Run `node vercel-build.mjs` to build the static assets alone.

Optional internship notifications require separate infrastructure. Deploy [alerts.ts](supabase/alerts.ts) as the intern-alert Edge Function with APP_ORIGIN set to your site origin. The handler verifies user tokens or a scheduled secret internally. Replace YOUR_PROJECT_REF in [community.sql](supabase/community.sql) before enabling the hourly job. Listings depend on external feeds and may expire.

## Privacy and limitations

This standalone edition starts with generic categories and zero budget estimates. Production records, environment files and earlier development history are excluded. Saved workspace records are access-controlled, not end-to-end encrypted. Use a private browser profile on shared devices because local edits can remain on the device. The calendar uses India time and budgets use INR. Renaming a category changes its label while retaining its underlying activity template.
