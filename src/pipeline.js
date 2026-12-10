import { normalizeDeal } from './core/deals.js';
import { buildDedupeKey } from './core/dedupe.js';

export function normalizeDataset(rawDeals, watchlists = []) {
  return dedupeDataset((Array.isArray(rawDeals) ? rawDeals : []).map((deal) => normalizeDeal(deal, watchlists)))
    .sort((a, b) => b.score - a.score || dateValue(b.postedAt) - dateValue(a.postedAt));
}

export function mergeDatasets(existing = [], incoming = [], watchlists = []) {
  const normalized = [...normalizeDataset(existing, watchlists), ...normalizeDataset(incoming, watchlists)];
  const byKey = new Map();
  for (const deal of normalized) {
    const key = buildDedupeKey(deal);
    const previous = byKey.get(key);
    if (!previous || dateValue(deal.postedAt) > dateValue(previous.postedAt)) byKey.set(key, deal);
  }
  return [...byKey.values()].sort((a, b) => b.score - a.score || dateValue(b.postedAt) - dateValue(a.postedAt));
}

function dedupeDataset(deals) {
  const seen = new Set();
  return deals.filter((deal) => {
    const key = buildDedupeKey(deal);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function dateValue(value) {
  const parsed = Date.parse(value ?? '');
  return Number.isFinite(parsed) ? parsed : 0;
}
