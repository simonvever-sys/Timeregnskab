# Påmindelser og platformbegrænsninger

Der er to lag af påmindelser:

1. **Push fra serveren (anbefalet).** En Supabase Edge Function (`send-reminders`) kører hvert minut, finder brugere der mangler at registrere dagen, og sender Web Push. Virker også når appen er lukket. Opsætning: se [push-setup.md](push-setup.md).
2. **Lokale notifikationer (reserve).** Mens appen er åben, tjekker `useReminderScheduler` hvert minut. Den er slået fra på enheder, der har en aktiv push-tilmelding, så man ikke får to påmindelser.

Begge lag bruger samme regler fra `supabase/functions/_shared/reminders.ts` (arbejdsdage, sluttid, første påmindelse, gentagelse, maks antal, dagens registrering), så de opfører sig ens.

Platformnoter:

- Android Chrome og desktop Chrome/Edge: push virker, når tilladelsen er givet.
- iPhone/iPad: appen skal ligge på hjemmeskærmen (iOS/iPadOS 16.4 eller nyere), og tilladelsen skal bedes om ved et tryk i appen.
- Tidszone: serveren bruger `profiles.timezone` (sættes ved at gemme indstillinger). Standard er Europe/Copenhagen.
