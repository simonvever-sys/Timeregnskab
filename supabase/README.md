# Supabase Auth redirect URLs

`resetPasswordForEmail()` bruger dynamisk:

```text
${window.location.origin}/update-password
```

Tilføj følgende URLs under Supabase Dashboard → Authentication → URL Configuration:

- `http://localhost:5173/update-password`
- Den tilsvarende produktions-URL, eksempelvis `https://app.eksempel.dk/update-password`

Sæt samtidig Site URL til den primære app-URL. Wildcards bør kun bruges i development, hvis de er nødvendige.
