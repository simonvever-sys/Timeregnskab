# Timeregnskab

Timeregnskab er en mobil-first webapp/PWA til enkel registrering af arbejdstimer. Den daglige arbejdsgang skal helst kunne klares på under 20 sekunder.

## Teknologistak

- React, Vite og TypeScript
- React Router til views/navigation
- Supabase som backend/database (via `src/lib/supabase.ts`)
- Vitest til tests
- vite-plugin-pwa til PWA-manifest og service worker

## Arkitektur og kodestandard

Hold UI, domænetyper, services og dataadgang adskilt. Komponenter skal være små og modulære; undgå at samle hele appens logik i én fil. Brug TypeScript strict mode, semantisk HTML og tilgængelige labels. Eksisterende funktionalitet må ikke brydes.

## Designprincipper

Designet skal være moderne, rent, mobil-first, touch-venligt og letlæseligt på telefon, tablet og desktop. Accentfarven skal komme fra ét centralt tokensystem. Understøt light/dark mode og hold navigationen brugbar med én hånd.

## Arbejdstidsberegning

Brugeren registrerer kun start- og sluttidspunkt; brugeren registrerer ikke pauser. Beregning skal ligge i en separat service/util og være deterministisk. Pause- og øvrige arbejdstidsregler må ikke hardcodes, før de er besluttet.

## Database og sikkerhed

Supabase-tabeller skal senere have tydelige typer, bruger-ejerskab og Row Level Security. Frontend må kun bruge offentlige runtime-konfigurationer (`VITE_SUPABASE_URL` og anon key). Læg aldrig secrets, service keys eller API-nøgler i frontend eller git.

## Lokal udvikling

```bash
npm install
npm run dev
```

Kør tests med `npm test` og produktionsbuild med `npm run build`. Nye features skal have relevante tests, og ændringer skal holdes modulære.
