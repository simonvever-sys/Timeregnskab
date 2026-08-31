# Påmindelser og platformbegrænsninger

Fase 5 bruger lokale browser-/service-worker-notifikationer, når Timeregnskab er åbent og browseren har givet permission. Scheduler’en kører hvert minut, bruger lokal tid, respekterer `work_days`, dagens registrering, offset, gentagelse og max antal.

Dette er ikke garanterede baggrundspåmindelser. Hvis appen er lukket, kræves Web Push: browserens push subscription, VAPID public key i frontend, VAPID private key som backend-secret og en backend/Edge Function med scheduler. Det er bevidst ikke implementeret i denne fase.

Platformnoter:

- Android Chrome og desktop Chrome/Edge kan bruge service-worker-notifikationer, når permission er givet; Web Push i baggrunden kræver stadig server-side afsendelse.
- iPhone/iPad kræver en webapp, der er føjet til Home Screen, og permission-anmodningen skal komme fra direkte brugerinteraktion. Web Push er understøttet fra iOS/iPadOS 16.4.
- En almindelig sidevisning og en lukket app kan ikke bruges som garanti for tidsplanlagte reminders.
