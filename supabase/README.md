# Supabase Auth redirect URLs

`resetPasswordForEmail()` bruger dynamisk:

```text
${window.location.origin}/update-password
```

Tilføj følgende URLs under Supabase Dashboard → Authentication → URL Configuration:

- `http://localhost:5173/update-password`
- Den tilsvarende produktions-URL, eksempelvis `https://app.eksempel.dk/update-password`

Sæt samtidig Site URL til den primære app-URL. Wildcards bør kun bruges i development, hvis de er nødvendige.

## Hvis login eller nulstilling af adgangskode driller

Tjek i denne rækkefølge:

1. **Vercel → Settings → Environment Variables:** `VITE_SUPABASE_URL` og `VITE_SUPABASE_ANON_KEY` skal være sat (anon/public key, aldrig service key). Efter ændring skal der laves en ny deploy. Mangler de, står der "Supabase er ikke konfigureret endnu".
2. **Authentication → URL Configuration:** Site URL skal være appens rigtige adresse (fx `https://din-app.vercel.app`), og `https://din-app.vercel.app/update-password` skal stå under Redirect URLs. Ellers kommer nulstillingslinket ikke tilbage til appen.
3. **Authentication → Sign In / Providers → Email:** Er "Confirm email" slået til, kan man først logge ind, når man har klikket på bekræftelseslinket. Appen viser nu "Din e-mail er ikke bekræftet" og har en knap til at sende mailen igen.
4. **Mail-grænser:** Supabases indbyggede mailafsender sender kun få mails i timen og leverer ofte til spam. Rammes grænsen, viser appen "for mange forsøg". Løsningen er at sætte egen SMTP op (Project Settings → Authentication → SMTP Settings).
5. **Mailprogrammer, der åbner links automatisk,** kan bruge nulstillingslinket, før du når det ("Linket er udløbet"). Bed om et nyt link, og åbn det direkte fra mailen.
6. **Authentication → Users:** Se om brugeren findes, og om e-mailen er bekræftet. Her kan du også sende nulstillingsmail eller sætte en ny adgangskode manuelt.
