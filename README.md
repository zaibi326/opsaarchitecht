# OpsArchitect AI

Maps how an organization works, finds unclear ownership, repeated approvals and
delays, and shows what to fix before automating. Built with TanStack Start and React.
Data is stored in Supabase.

## Run locally

```sh
npm ci
npm run dev
```

Without the Supabase variables the app uses temporary in-memory data.

## Test and build

```sh
npm test
npx tsc --noEmit
npm run build                            # Cloudflare Workers
NITRO_PRESET=node-server npm run build   # plain Node server
```

## Deploy to Cloudflare Workers

1. Create a Supabase project. In its SQL editor, run the first file in `supabase/migrations`.
2. In Cloudflare, import this repository as a Worker. Build command: `npm run build`.
   Deploy command: `npx wrangler deploy`. Worker name: `opsarchitect`.
3. Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` as runtime secrets.
   Never commit the service role key.
4. Add the custom domain under the Worker's Domains settings.

Password hashing takes about 70 ms of CPU time, so use the Workers Paid plan.
The Free plan allows 10 ms per request.

## Known limits

- All app data is one JSON document in the `app_state` table. Two people saving at the
  same moment can overwrite each other. Move to separate tables before adding many customers.
- Email actions in Automations are simulated.
- The hospitality and healthcare pages use demo data. No hotel or hospital system is connected.
- Signing in with an unknown email creates a new account.
