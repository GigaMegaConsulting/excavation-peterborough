# excavation-peterborough

Local lead generation site for **excavation** in **Peterborough, ON**.

Generated from the [lead-landlord](../../) template.

## Stack

- Next.js 16 (App Router) + Turbopack
- React 19
- Tailwind CSS v4
- TypeScript

## Develop

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

## Deploy

Deployed to Vercel. Domain: **peterboroughexcavation.com**.

## Per-site config

All site-specific copy lives in [`src/lib/site.config.ts`](src/lib/site.config.ts). UI strings (form labels etc.) by language live in [`src/lib/copy.ts`](src/lib/copy.ts).

## Lead handling (built in)

Every new site ships with the automatic reply system: `/api/lead` (form → email + SMS handoff), `/api/sms` (TwiML auto-reply), `/api/voice` (voicemail, or live forward to `PARTNER_PHONE` with whisper + recording + voicemail fallback), `/api/voice/recorded` + `/api/voice/recording-ready` (SMS the caller, transcribe with ElevenLabs Scribe, email the owner), `/api/reply` (secret-protected catch-up used by the daily audit).

Per-site setup after `generate-site`:
1. Buy a Twilio number, set `phone`/`phoneDisplay` in `site.config.ts`, point the number's voice + SMS webhooks at `https://<domain>/api/voice` and `/api/sms`.
2. Fill `siteConfig.referral` with ONE local business (name, phone, url) — the trial prospect.
3. Vercel env: `BREVO_API_KEY`, `LEAD_TO_EMAIL`, `LEAD_FROM_EMAIL`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `ELEVENLABS_API_KEY`, `REPLY_SECRET` (and `PARTNER_*` once a trial starts).
4. Add the site to `mission-control/data/lead-landlord/sites.json` with `twilioNumber` and `replySecretEnv` so the daily audit covers it.
