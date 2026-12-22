# Automatisk backup til Google Drive

Appen kan gemme en backup-fil (`Timeregnskab backup.csv`) i brugerens egen Google Drive og opdatere den hver dag,
hver uge eller hver 14. dag. Appen får kun adgang til filer, den selv har oprettet (`drive.file`).

## Sådan virker det

1. Brugeren trykker **Forbind Google Drive** under Indstillinger → Backup og giver tilladelse hos Google.
2. Edge Function `cloud-backup` bytter Googles engangskode til en varig adgangsnøgle (refresh token).
   Nøglen gemmes i `cloud_backup_tokens`, som ingen app kan læse (kun serveren).
3. pg_cron kalder funktionen én gang i døgnet. Den opdaterer alle, hvis tid er kommet.

## Opsætning (én gang)

### 1. Google Cloud

1. Gå til <https://console.cloud.google.com> og opret et projekt, fx "Timeregnskab".
2. **APIs & Services → Library**: søg efter **Google Drive API** og tryk **Enable**.
3. **APIs & Services → OAuth consent screen** (kaldes også Google Auth Platform):
   - User type: **External**.
   - App name: Timeregnskab. Support-mail og developer-mail: din egen.
   - **Scopes**: tilføj `.../auth/drive.file`.
   - Tryk **Publish app** (Publishing status: _In production_). Ellers udløber adgangen efter 7 dage.
4. **Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**.
   - **Authorized redirect URIs**: `https://DIT-DOMÆNE/settings` (den adresse, appen kører på). Tilføj evt. også
     `http://localhost:5173/settings` til test.
   - Gem. Du får et **Client ID** og et **Client secret**.

### 2. Supabase

- Function secrets (tastes i Supabase-dialogen, aldrig i git): `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.
  `CRON_SECRET` findes allerede fra push-påmindelserne.
- Kør migrationen `202612220001_cloud_backups.sql` og udrul funktionen `cloud-backup` med `--no-verify-jwt`.
- Opret et cron-job, der en gang i døgnet kalder `https://<projekt>.supabase.co/functions/v1/cloud-backup` med
  headeren `x-cron-secret`.

### 3. Vercel

Sæt `VITE_GOOGLE_CLIENT_ID` (kun Client ID, som er offentligt) og udrul igen. **Client secret må aldrig i Vercel
eller git.**

## Google-advarslen "ikke verificeret app"

Så længe appen ikke er godkendt af Google, viser Google en advarsel, og højst 100 personer kan forbinde. Med kun
`drive.file` er scopet ikke-følsomt, så godkendelsen er enkel (indsend appen fra consent screen). Indtil da kan man
trykke **Avanceret → Fortsæt**.
