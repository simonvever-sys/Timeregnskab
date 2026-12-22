/** Google OAuth + Drive calls. Only the narrow `drive.file` scope is used: the app can touch only files it created itself. */
import type { DriveClient } from './run.ts';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';

export interface GoogleConfig {
  clientId: string;
  clientSecret: string;
}

async function tokenRequest(config: GoogleConfig, params: Record<string, string>) {
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: config.clientId, client_secret: config.clientSecret, ...params }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(body?.error === 'invalid_grant' ? 'invalid_grant' : `google ${response.status}`);
  return body as { access_token: string; refresh_token?: string };
}

/** Swaps the one-time code from Google's consent screen for a long-lived refresh token. */
export async function exchangeCode(config: GoogleConfig, code: string, redirectUri: string): Promise<string> {
  const body = await tokenRequest(config, {
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
  });
  if (!body.refresh_token) throw new Error('Google gav ingen varig adgang. Prøv at forbinde igen.');
  return body.refresh_token;
}

export async function revokeToken(token: string): Promise<void> {
  await fetch('https://oauth2.googleapis.com/revoke', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ token }),
  }).catch(() => undefined);
}

export function createDriveClient(config: GoogleConfig): DriveClient {
  return {
    async accessToken(refreshToken) {
      return (await tokenRequest(config, { grant_type: 'refresh_token', refresh_token: refreshToken }))
        .access_token;
    },

    async upload(accessToken, fileId, name, content) {
      const auth = { Authorization: `Bearer ${accessToken}` };
      if (fileId) {
        const update = await fetch(
          `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=media`,
          { method: 'PATCH', headers: { ...auth, 'Content-Type': 'text/csv; charset=utf-8' }, body: content },
        );
        if (update.ok) return fileId;
        // The person deleted the file in Drive: fall through and make a new one.
        if (update.status !== 404) throw new Error(`drive update ${update.status}`);
      }
      const boundary = `tr${crypto.randomUUID()}`;
      const body =
        `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
        `${JSON.stringify({ name, mimeType: 'text/csv' })}\r\n` +
        `--${boundary}\r\nContent-Type: text/csv; charset=UTF-8\r\n\r\n${content}\r\n--${boundary}--`;
      const create = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',
        {
          method: 'POST',
          headers: { ...auth, 'Content-Type': `multipart/related; boundary=${boundary}` },
          body,
        },
      );
      if (!create.ok) throw new Error(`drive create ${create.status}`);
      return (await create.json()).id as string;
    },
  };
}
