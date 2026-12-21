// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { consumeJustUpdated } from './updateService';

describe('consumeJustUpdated', () => {
  beforeEach(() => localStorage.clear());

  it('is quiet on the very first visit', () => {
    expect(consumeJustUpdated('build-1')).toBe(false);
  });

  it('is quiet when the build has not changed', () => {
    consumeJustUpdated('build-1');
    expect(consumeJustUpdated('build-1')).toBe(false);
  });

  it('reports a newer build exactly once', () => {
    consumeJustUpdated('build-1');
    expect(consumeJustUpdated('build-2')).toBe(true);
    expect(consumeJustUpdated('build-2')).toBe(false);
  });
});
