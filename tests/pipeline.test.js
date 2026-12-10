import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { mergeDatasets, normalizeDataset } from '../src/pipeline.js';

const watchlists = JSON.parse(await readFile(new URL('../data/watchlists.json', import.meta.url), 'utf8'));
const sources = JSON.parse(await readFile(new URL('../data/sources.json', import.meta.url), 'utf8'));

test('pano, CLI and validator pipeline share watchlist scoring and safe URL normalization', () => {
  const deal = normalizeDataset([{
    title: 'Ekran kartı fırsatı 13.500 TL',
    url: 'https://shop.example/product?variant=blue&utm_source=feed',
    sourceTrust: 0.8,
    postedAt: new Date().toISOString()
  }], watchlists)[0];
  assert.equal(deal.watchlistMatch, 'Ekran kartı hedefi');
  assert.equal(deal.canonicalUrl, 'https://shop.example/product?variant=blue');
  assert.equal(deal.url, 'https://shop.example/product?variant=blue&utm_source=feed');
  assert.ok(deal.score > 0);

  const unsafe = normalizeDataset([{ title: 'Test fırsatı', url: 'http://192.168.1.1/admin' }], watchlists)[0];
  assert.equal(unsafe.url, null);
  assert.equal(unsafe.canonicalUrl, null);
});

test('merged deal sets preserve existing records when no live item arrives', () => {
  const existing = [
    { title: 'RX ekran kartı 12.000 TL', url: 'https://shop.example/gpu?variant=16gb', price: 12000, postedAt: '2026-12-01T10:00:00Z' },
    { title: 'RX ekran kartı 12.000 TL', url: 'https://shop.example/gpu?variant=8gb', price: 12000, postedAt: '2026-12-01T10:00:00Z' }
  ];
  const merged = mergeDatasets(existing, [], watchlists);
  assert.equal(merged.length, 2);
  assert.deepEqual(new Set(merged.map((deal) => deal.canonicalUrl)), new Set([
    'https://shop.example/gpu?variant=16gb',
    'https://shop.example/gpu?variant=8gb'
  ]));
});

test('legacy target prices and newer budget limits coexist in the canonical watchlist', () => {
  const displayRule = watchlists.find((rule) => rule.name === '27 inch monitör');
  assert.equal(displayRule.maxPrice, 5000);
  assert.equal(displayRule.targetPrice, 8500);
  for (const keyword of ['ram', 'priz', 'fiş', 'yemek', 'klozet', 'koltuğu', 'koduyla']) {
    assert.ok(watchlists.some((rule) => rule.keywords.includes(keyword)), `${keyword} listede olmalı`);
  }
});

test('canonical source inventory keeps the replacement and disabled legacy feed distinct', () => {
  assert.equal(new Set(sources.map((source) => source.id)).size, sources.length);
  assert.ok(sources.some((source) => source.url === 'https://forum.donanimhaber.com/sicak-firsatlar--f193' && source.type === 'forum_html'));
  assert.ok(sources.some((source) => source.url === 'https://forum.donanimhaber.com/rss/forum/193' && source.type === 'disabled'));
});
