import test from 'node:test';
import assert from 'node:assert/strict';

import { extractBestPrice, normalizePrice } from '../src/core/price.js';
import { canonicalizeUrl, isSafePublicUrl } from '../src/core/url.js';
import { buildDedupeKey } from '../src/core/dedupe.js';
import { scoreDeal, labelForScore } from '../src/core/scoring.js';
import { summarizeSources } from '../src/core/sourceStats.js';
import { normalizeDeal, isSponsoredDeal } from '../src/core/deals.js';

test('normalizes Turkish TL prices from common deal text', () => {
  assert.equal(normalizePrice('12.999,90 TL'), 12999.9);
  assert.equal(normalizePrice('12999₺'), 12999);
  assert.equal(extractBestPrice('Sepette koduyla 14.999 TL yerine 12.999 TL'), 12999);
});

test('canonicalizes marketplace URLs and strips tracking parameters', () => {
  const url = canonicalizeUrl('https://www.amazon.com.tr/dp/B0ABC12345?tag=aff&utm_source=tg&ref=x');
  assert.equal(url, 'https://www.amazon.com.tr/dp/B0ABC12345');
});

test('blocks unsafe SSRF-prone URLs', () => {
  assert.equal(isSafePublicUrl('https://example.com/product'), true);
  assert.equal(isSafePublicUrl('http://127.0.0.1:8000/admin'), false);
  assert.equal(isSafePublicUrl('http://169.254.169.254/latest/meta-data'), false);
  assert.equal(isSafePublicUrl('javascript:alert(1)'), false);
});

test('builds stable dedupe key from canonical URL first', () => {
  const key = buildDedupeKey({
    title: 'Samsung SSD 2TB 5299 TL',
    price: 5299,
    url: 'https://example.com/product?id=1&utm_campaign=x',
    sourceId: 'telegram-demo',
    externalId: '42',
    postedAt: '2026-07-20T12:00:00Z'
  });
  assert.equal(key, 'url:https://example.com/product?id=1');
});

test('scores strong fresh target-hit coupon deals above 85', () => {
  const result = scoreDeal({
    price: 12999,
    targetPrice: 15000,
    regularPrice: 16999,
    sourceTrust: 0.85,
    hasCoupon: true,
    matchedWatchlist: true,
    postedAt: new Date().toISOString(),
    sourceCount: 2,
    hasUrl: true
  });
  assert.equal(result.label, 'Strong Deal');
  assert.ok(result.score >= 85, `score=${result.score}`);
  assert.ok(result.confidence >= 0.7, `confidence=${result.confidence}`);
  assert.equal(labelForScore(42), 'Watch');
});

test('flags affiliate or sponsored deal signals and prevents inflated strong scoring', () => {
  const raw = {
    title: 'AMD RX 9060 XT 16GB ekran kartı sepette 12.999 TL',
    description: 'Kupon koduyla iyi fiyat. Affiliate link olabilir.',
    regularPrice: 14999,
    url: 'https://www.amazon.com.tr/dp/B0ABC12345?tag=affiliate&utm_source=telegram',
    sourceTrust: 0.8,
    postedAt: new Date().toISOString(),
    sourceCount: 2
  };
  assert.equal(isSponsoredDeal(raw), true);
  const deal = normalizeDeal(raw, [{
    name: 'Ekran kartı hedefi',
    keywords: ['ekran kartı', 'rx', 'gpu'],
    maxPrice: 15000,
    category: 'Teknoloji'
  }]);
  assert.equal(deal.sponsored, true);
  assert.ok(deal.score < 85, `sponsored score should not be strong: ${deal.score}`);
  assert.equal(deal.label, 'Good Deal');
  assert.ok(deal.reasons.some((reason) => reason.includes('Sponsorlu')));
});

test('does not flag plain source reference query parameters as sponsored', () => {
  assert.equal(isSponsoredDeal({
    title: 'Samsung SSD indirimi',
    url: 'https://example.com/samsung-ssd?ref=rss'
  }), false);
});

test('does not match numeric watchlist keywords inside unrelated prices', () => {
  const deal = normalizeDeal({
    title: 'Filtre kahve 1kg 279 TL market kampanyası',
    description: 'Market fırsatı, teknoloji ürünü değildir.',
    sourceTrust: 0.75,
    postedAt: new Date().toISOString()
  }, [{
    name: '27 inch monitör',
    keywords: ['monitör', '27', 'ips'],
    maxPrice: 5000,
    category: 'Teknoloji'
  }]);
  assert.equal(deal.watchlistMatch, null);
  assert.equal(deal.category, 'Market');
});

test('summarizes active, degraded and inactive sources', () => {
  const stats = summarizeSources([
    { status: 'active', type: 'telegram_public_web' },
    { status: 'active', type: 'rss' },
    { status: 'degraded', type: 'telegram_public_web' },
    { status: 'inactive', type: 'rss' }
  ]);
  assert.deepEqual(stats, {
    total: 4,
    active: 2,
    degraded: 1,
    inactive: 1,
    byType: { telegram_public_web: 2, rss: 2 }
  });
});

