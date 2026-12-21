import { useState } from 'react';
import { applyUpdate, checkForUpdate, isUpdateReady } from '../services/updateService';

const builtOn = new Intl.DateTimeFormat('da-DK', { dateStyle: 'long', timeStyle: 'short' }).format(
  new Date(__APP_BUILD__),
);

/** Version line and a manual "look for updates" button for Settings. */
export function AppVersion() {
  const [state, setState] = useState<'idle' | 'checking' | 'latest' | 'found'>(
    isUpdateReady() ? 'found' : 'idle',
  );

  async function check() {
    setState('checking');
    setState((await checkForUpdate()) ? 'found' : 'latest');
  }

  return (
    <div className="app-version">
      <p className="field-hint">
        Version {__APP_VERSION__}, bygget {builtOn}
      </p>
      {state === 'found' ? (
        <button type="button" className="primary-button" onClick={() => void applyUpdate()}>
          Opdatér nu
        </button>
      ) : (
        <button
          type="button"
          className="secondary-button"
          disabled={state === 'checking'}
          onClick={() => void check()}
        >
          {state === 'checking' ? 'Søger…' : 'Søg efter opdatering'}
        </button>
      )}
      {state === 'latest' && (
        <p className="field-hint" role="status">
          Du har den nyeste version.
        </p>
      )}
    </div>
  );
}
