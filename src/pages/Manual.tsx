import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { MadeBy } from '../components/MadeBy';
import { PageHeader } from '../components/PageHeader';
import '../styles/manual.css';

interface Topic {
  id: string;
  title: string;
  body: ReactNode;
}

const TOPICS: Topic[] = [
  {
    id: 'daily',
    title: 'Registrer din dag',
    body: (
      <>
        <p>
          På forsiden står dagens panel. Har du arbejdet dine normale timer, trykker du på{' '}
          <strong>Godkend</strong>, og dagen er gemt.
        </p>
        <p>
          Var tiderne anderledes, trykker du på <strong>Andre tider</strong> eller på knappen{' '}
          <strong>Registrer</strong> i bunden. Skriv kun, hvornår du mødte, og hvornår du gik hjem. Timerne er
          slut minus start. Appen trækker ikke pause fra, det gør regnskabet.
        </p>
        <p>
          Du kan skrive en <strong>note</strong> til dagen, for eksempel hvor du har arbejdet. Noten følger
          med i mailen og i Excel-filen.
        </p>
      </>
    ),
  },
  {
    id: 'absence',
    title: 'Syg eller fri',
    body: (
      <>
        <p>
          Skal du ikke registrere timer i dag, trykker du på <strong>Syg</strong> eller <strong>Fri</strong>{' '}
          under Godkend-knappen. Så får du ingen påmindelse den dag.
        </p>
        <p>
          Sygedage står som &quot;Syg&quot; i regnskabet og tæller 0 timer. Fridage kommer ikke med i mailen.
          Begge dele tages ud af ugens norm. Kom du til at trykke forkert, trykker du på{' '}
          <strong>Fortryd</strong>.
        </p>
      </>
    ),
  },
  {
    id: 'jobs',
    title: 'Flere arbejdsgivere',
    body: (
      <>
        <p>
          Du har samme login til alle dine jobs. Skift job med knappen øverst i appen (i menuen til venstre på
          computer). Alt på siden gælder det job, du har valgt: timer, rapporter og farve.
        </p>
        <p>
          Tilføj et nyt job under <strong>Indstillinger → Arbejdsgivere</strong>. Hvert job har sit eget navn,
          sin egen farve, sine egne arbejdsdage, timer pr. uge og chefens mailadresse.
        </p>
      </>
    ),
  },
  {
    id: 'reports',
    title: 'Send regnskab til din chef',
    body: (
      <>
        <p>
          Åbn <strong>Rapporter</strong> og vælg uge eller måned. Tryk på send, så åbner din mailapp med
          regnskabet klar til din chef. Du kan også kopiere tabellen eller hente den som Excel-fil.
        </p>
        <p>
          Tabellen viser dato, mødt, gået hjem, timer og din note. Dage, hvor du ikke skulle arbejde, er ikke
          med. Mangler du at registrere en arbejdsdag, står der &quot;MANGLER REGISTRERING&quot;. Chefens mail
          skriver du under Indstillinger.
        </p>
      </>
    ),
  },
  {
    id: 'hours',
    title: 'Ret tidligere dage',
    body: (
      <p>
        Under <strong>Timer</strong> ser du ugerne en ad gangen. Tryk på en dag for at rette den eller
        registrere en dag, du har glemt.
      </p>
    ),
  },
  {
    id: 'look',
    title: 'Farver og udseende',
    body: (
      <p>
        Under <strong>Indstillinger</strong> vælger du lys, mørk eller automatisk tema. Hvert job har sin egen
        farve, som du vælger i jobbets indstillinger.
      </p>
    ),
  },
  {
    id: 'reminders',
    title: 'Påmindelser',
    body: (
      <>
        <p>
          Slå <strong>Send påmindelser</strong> til under Indstillinger. Du får en besked efter arbejdstid,
          hvis dagen ikke er registreret. Tryk på beskeden for at åbne registreringen.
        </p>
        <p>
          Tænd også <strong>Push på denne enhed</strong> på hver telefon eller computer, du vil have beskeder
          på. Har du flere jobs, får du kun én påmindelse om dagen.
        </p>
      </>
    ),
  },
  {
    id: 'install',
    title: 'Læg appen på telefonen',
    body: (
      <>
        <p>
          <strong>iPhone:</strong> Åbn siden i Safari, tryk på Del-ikonet og vælg &quot;Føj til
          hjemmeskærm&quot;. Påmindelser virker først, når appen ligger på hjemmeskærmen.
        </p>
        <p>
          <strong>Android:</strong> Åbn siden i Chrome, tryk på menuen og vælg &quot;Installer app&quot;.
        </p>
      </>
    ),
  },
  {
    id: 'backup',
    title: 'Backup af dine timer',
    body: (
      <p>
        Dine timer ligger i skyen, men du kan altid hente en kopi. Gå til{' '}
        <strong>Indstillinger → Backup</strong> og tryk på <strong>Hent backup</strong>. Du får én fil med
        alle dine timer fra alle arbejdsgivere, som kan åbnes i Excel. Gem den et sikkert sted en gang
        imellem. Vil du have det gjort automatisk, så tryk på <strong>Forbind Google Drive</strong> samme
        sted. Så opdaterer appen en fil i din egen Drive hver dag, uge eller 14. dag. Appen kan kun se den
        fil, den selv har lavet.
      </p>
    ),
  },
  {
    id: 'update',
    title: 'Opdateringer',
    body: (
      <p>
        Kommer der en ny version, står der en besked øverst. Tryk på <strong>Opdatér</strong>, så henter appen
        den nyeste version. Du kan også trykke på <strong>Søg efter opdatering</strong> nederst i
        Indstillinger.
      </p>
    ),
  },
];

export function Manual() {
  return (
    <section className="page manual">
      <Link to="/settings" className="text-link manual__back">
        <ChevronLeft size={16} aria-hidden="true" /> Indstillinger
      </Link>
      <PageHeader title="Manual" description="Sådan bruger du Timeregnskab." />
      <div className="manual__list">
        {TOPICS.map((topic, index) => (
          <details key={topic.id} className="manual__topic" open={index === 0}>
            <summary>{topic.title}</summary>
            <div className="manual__body">{topic.body}</div>
          </details>
        ))}
      </div>
      <MadeBy />
    </section>
  );
}
