import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeSourceHealth } from '../src/health.js';

test('summarizes source health counts', () => {
  const summary = summarizeSourceHealth([
    { status: 'tamam' },
    { status: 'uyarı' },
    { status: 'hata' },
    { status: 'devre dışı' }
  ]);

  assert.equal(summary.ok, 1);
  assert.equal(summary.warn, 1);
  assert.equal(summary.fail, 1);
  assert.equal(summary.disabled, 1);
  assert.equal(summary.total, 4);
});