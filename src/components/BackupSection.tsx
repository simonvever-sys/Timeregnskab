import { Download } from 'lucide-react';
import { useState } from 'react';
import { CloudBackupSection } from './CloudBackupSection';
import { useAuth } from '../context/AuthContext';
import { backupFilename, buildBackupCsv } from '../services/backupService';
import { getAllEntries } from '../services/timeEntryService';
import { toLocalDateString } from '../utils/date';

/** Downloads every registration, across all jobs, as one text file the person can keep. */
export function BackupSection() {
  const { user, workplaces } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function download() {
    if (!user) return;
    setBusy(true);
    setMessage('');
    try {
      const entries = await getAllEntries(user.id);
      const csv = buildBackupCsv(workplaces, entries);
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const link = Object.assign(document.createElement('a'), {
        href: url,
        download: backupFilename(toLocalDateString()),
      });
      link.click();
      URL.revokeObjectURL(url);
      setMessage(`Backup hentet med ${entries.length} registreringer.`);
    } catch {
      setMessage('Backuppen kunne ikke hentes. Prøv igen.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="backup">
      <p className="field-hint">
        Henter alle dine timer fra alle arbejdsgivere som én fil, der kan åbnes i Excel. Gem den et sikkert
        sted, for eksempel i din mail eller på en sky, en gang imellem.
      </p>
      <button type="button" className="secondary-button" onClick={download} disabled={busy}>
        <Download size={17} aria-hidden="true" /> {busy ? 'Henter…' : 'Hent backup'}
      </button>
      {message && (
        <p className="field-hint" role="status">
          {message}
        </p>
      )}
      <hr className="backup__divider" />
      <CloudBackupSection />
    </div>
  );
}
