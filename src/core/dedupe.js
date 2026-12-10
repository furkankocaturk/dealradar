import { canonicalizeUrl } from './url.js';

export function buildDedupeKey(deal) {
  const canonical = deal.url ? canonicalizeUrl(deal.url) : null;
  if (canonical) return `url:${canonical}`;
  if (deal.sourceId && deal.externalId) return `source:${deal.sourceId}:${deal.externalId}`;

  const title = normalizeText(deal.title ?? 'untitled');
  const price = deal.price ?? 'no-price';
  const bucket = dateBucket(deal.postedAt);
  return `text:${title}:${price}:${bucket}`;
}

export function normalizeText(text) {
  return String(text)
    .toLocaleLowerCase('tr-TR')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function dateBucket(value) {
  const date = value ? new Date(value) : new Date(0);
  if (Number.isNaN(date.getTime())) return 'unknown-date';
  return date.toISOString().slice(0, 10);
}
