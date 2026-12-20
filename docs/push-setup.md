# Opsætning af push-påmindelser

Det her skal gøres én gang. Der ligger ingen hemmelige nøgler i koden; de sættes som secrets hos Supabase og Vercel.

## 1. Lav VAPID-nøgler
```bash
npx web-push generate-vapid-keys
```
Gem både public og private key. Den private må aldrig i frontend eller git.

## 2. Kør migrationerne
Kør i Supabase SQL editor (eller `npx supabase db push`):
- `supabase/migrations/202612200001_push_subscriptions.sql`
- `supabase/migrations/202612200002_profile_timezone.sql`

## 3. Sæt secrets til funktionen
```bash
npx supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:din@mail.dk CRON_SECRET=<lang tilfældig tekst>
```

## 4. Udrul funktionen
```bash
npx supabase functions deploy send-reminders --no-verify-jwt
```
`--no-verify-jwt` er nødvendig, fordi cron-jobbet kalder funktionen med `x-cron-secret` i stedet for en bruger-token. Funktionen tjekker selv secret eller bruger-JWT.

## 5. Start cron-jobbet
Åbn `supabase/cron.sql.example`, indsæt projekt-ref og `CRON_SECRET`, og kør det i SQL editor. Gem ikke den udfyldte version i git.

## 6. Public key i frontend (Vercel)
Sæt `VITE_VAPID_PUBLIC_KEY` (kun den offentlige) i Vercel → Settings → Environment Variables, og deploy igen.

## 7. Test
Indstillinger → Påmindelser → slå "Push på denne enhed" til → "Send testnotifikation".
På iPhone: føj appen til hjemmeskærmen først og åbn den derfra.

## Fejlfinding
- Testen fejler: er funktionen udrullet, og er secrets sat? Se Supabase → Edge Functions → Logs.
- Ingen påmindelser, men test virker: tjek at cron-jobbet kører (`select * from cron.job_run_details order by start_time desc limit 5;`), at "Send påmindelser" er slået til, og at dagen ikke allerede er registreret.
- Døde tilmeldinger (afinstalleret app) fjernes automatisk.

## Prompt til Codex/ChatGPT
> Læs AGENTS.md og docs/push-setup.md. Push-påmindelser er implementeret i `supabase/functions/send-reminders`, `supabase/functions/_shared/reminders.ts`, `src/services/pushService.ts` og `src/components/PushDevice.tsx`. Bevar reglerne i `_shared/reminders.ts` som eneste sted for påmindelseslogik, ingen secrets i frontend, og kør `npm test` og `npm run build` efter ændringer.
