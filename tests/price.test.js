import test from 'node:test';
import assert from 'node:assert/strict';
import { extractPrice, inferCategory, dedupeDeals } from '../src/utils.js';
import { scoreDeal } from '../src/score.js';

test('extracts Turkish lira prices with dot separators', () => {
  assert.equal(extractPrice('RX 9060 XT 12.999 TL'), 12999);
  assert.equal(extractPrice('Monitör ₺8.499'), 8499);
});

test('infers category from watchlist keyword', () => {
  const watchlist = [{ keyword: 'ekran kartı', category: 'Ekran Kartı' }];
  assert.equal(inferCategory('Ekran kartı indirimi', watchlist), 'Ekran Kartı');
});

test('scores target price hits as strong deals', () => {
  const deal = { title: 'RX ekran kartı 12.999 TL', price: 12999, sourceTrust: 0.8 };
  const scored = scoreDeal(deal, [{ keyword: 'ekran kartı', targetPrice: 14000, category: 'GPU' }]);
  assert.ok(scored.score >= 70);
});

test('score reasons explain the signal', () => {
  const deal = { title: 'Kodu ile 300 TL iade', price: 300, sourceTrust: 0.9 };
  const scored = scoreDeal(deal, [{ keyword: 'kodu', category: 'Kupon' }]);
  assert.ok(scored.reasons.some(reason => reason.includes('takip')));
  assert.ok(scored.reasons.some(reason => reason.includes('kaynak güveni')));
});

test('dedupes deals by URL', () => {
  assert.equal(dedupeDeals([{ url: 'a' }, { url: 'a' }, { url: 'b' }]).length, 2);
});
