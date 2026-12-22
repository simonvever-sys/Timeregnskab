import { CloudUpload } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  type CloudBackup,
  connectGoogleDrive,
  consumeGoogleState,
  disconnectCloudBackup,
  getCloudBackup,
  isGoogleConfigured,
  setCloudBackupFrequency,
  startGoogleConnect,
  syncCloudBackupNow,
} from '../services/cloudBackupService';

const stamp = new Intl.DateTimeFormat('da-DK', { dateStyle: 'long', timeStyle: 'short' });
const FREQUENCIES = [
  { days: 1, label: 'Hver dag' },
  { days: 7, label: 'Hver uge' },
  { days: 14, label: 'Hver 14. dag' },
] as const;

/** Automatic backup to the person's own Google Drive. Handles the return from Google's consent screen too. */
export function CloudBackupSection() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [backup, setBackup] = useState<CloudBackup | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const reload = useCallback(async () => {
    if (!user) return;
    setBackup(await getCloudBackup(user.id));
    setLoaded(true);
  }, [user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  // Google sends the person back to /settings?code=...&state=...
  const code = params.get('code');
  const state = params.get('state');
  const googleError = params.get('error');
  useEffect(() => {
    if (!code && !googleError) return;
    setParams({}, { replace: true });
    if (googleError) return setMessage('Du afbrød forbindelsen til Google Drive.');
    if (!consumeGoogleState(state))
      return setMessage('Forbindelsen blev afvist af sikkerhedsgrunde. Prøv igen.');
    setBusy(true);
    connectGoogleDrive(code!)
      .then((result) =>
        setMessage(result.ok ? 'Google Drive er forbundet, og første backup er gemt.' : result.error),
      )
      .catch((e: Error) => setMessage(e.message))
      .finally(() => {
        setBusy(false);
        void reload();
      });
  }, [code, state, googleError, setParams, reload]);

  async function run(action: () => Promise<unknown>, done: string) {
    setBusy(true);
    setMessage('');
    try {
      await action();
      setMessage(done);
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
      await reload();
    }
  }

  if (!isGoogleConfigured())
    return (
      <p className="field-hint">
        Automatisk backup til Google Drive er ikke sat op endnu. Se docs/cloud-backup.md.
      </p>
    );
  if (!loaded) return null;

  if (!backup)
    return (
      <div className="backup">
        <p className="field-hint">
          Få appen til at gemme en backup-fil i din egen Google Drive med jævne mellemrum. Den opdaterer den
          samme fil hver gang, og den kan kun se filer, den selv har lavet.
        </p>
        <button type="button" className="secondary-button" onClick={startGoogleConnect} disabled={busy}>
          <CloudUpload size={17} aria-hidden="true" /> Forbind Google Drive
        </button>
        {message && (
          <p className="field-hint" role="status">
            {message}
          </p>
        )}
      </div>
    );

  return (
    <div className="backup">
      <p className="field-hint">
        Google Drive er forbundet. Filen &quot;Timeregnskab backup.csv&quot; i din Drive opdateres automatisk.
      </p>
      <label>
        Hvor ofte?
        <select
          value={backup.frequencyDays}
          disabled={busy}
          onChange={(e) =>
            void run(
              () => setCloudBackupFrequency(Number(e.target.value) as 1 | 7 | 14),
              'Hyppigheden er gemt.',
            )
          }
        >
          {FREQUENCIES.map((f) => (
            <option key={f.days} value={f.days}>
              {f.label}
            </option>
          ))}
        </select>
      </label>
      <p className="field-hint" role="status">
        {backup.lastError
          ? backup.lastError
          : backup.lastSyncedAt
            ? `Sidst opdateret ${stamp.format(new Date(backup.lastSyncedAt))}.`
            : 'Endnu ikke opdateret.'}
      </p>
      {backup.lastError?.includes('Forbind igen') && (
        <button type="button" className="secondary-button" onClick={startGoogleConnect} disabled={busy}>
          <CloudUpload size={17} aria-hidden="true" /> Forbind Google Drive igen
        </button>
      )}
      <div className="job-add__actions">
        <button
          type="button"
          className="secondary-button"
          disabled={busy}
          onClick={() => void run(syncCloudBackupNow, 'Backuppen er opdateret.')}
        >
          {busy ? 'Arbejder…' : 'Opdatér nu'}
        </button>
        {confirmDisconnect ? (
          <>
            <button
              type="button"
              className="secondary-button"
              disabled={busy}
              onClick={() =>
                void run(disconnectCloudBackup, 'Google Drive er frakoblet.').then(() =>
                  setConfirmDisconnect(false),
                )
              }
            >
              Ja, frakobl
            </button>
            <button type="button" className="text-link" onClick={() => setConfirmDisconnect(false)}>
              Behold
            </button>
          </>
        ) : (
          <button type="button" className="text-link" onClick={() => setConfirmDisconnect(true)}>
            Frakobl Google Drive
          </button>
        )}
      </div>
      {message && (
        <p className="field-hint" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
