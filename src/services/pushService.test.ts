import { describe, expect, it } from 'vitest';
import { urlBase64ToUint8Array } from './pushService';

describe('urlBase64ToUint8Array', () => {
  it('decodes URL-safe base64 with and without padding', () => {
    expect(Array.from(urlBase64ToUint8Array('AQID'))).toEqual([1, 2, 3]);
    expect(Array.from(urlBase64ToUint8Array('AQI'))).toEqual([1, 2]);
  });

  it('handles the URL-safe alphabet', () => {
    // 0xfb 0xff 0xbf is "-_-_" in URL-safe base64 ("+/+/" in the standard alphabet).
    expect(Array.from(urlBase64ToUint8Array('-_-_'))).toEqual([0xfb, 0xff, 0xbf]);
  });
});
