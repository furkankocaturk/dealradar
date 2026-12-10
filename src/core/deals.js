import { extractBestPrice } from './price.js';
import { extractUrls, canonicalizeUrl, isSafePublicUrl } from './url.js';
import { buildDedupeKey } from './dedupe.js';
import { scoreDeal } from './scoring.js';

export function normalizeDeal(raw, watchlists = []) {
  const text = [raw.title, raw.description, raw.text].filter(Boolean).join('\n');
  const price = raw.price ?? extractBestPrice(text);
  const urls = raw.url ? [raw.url] : extractUrls(text);
  const candidateUrl = urls.find(isSafePublicUrl) ?? null;
  const url = candidateUrl;
  const watch = matchWatchlist(text, price, watchlists);
  const sponsored = isSponsoredDeal(raw);
  const scoring = scoreDeal({
    price,
    targetPrice: watch?.targetPrice ?? watch?.maxPrice,
    regularPrice: raw.regularPrice,
    sourceTrust: raw.sourceTrust ?? 0.7,
    hasCoupon: /kupon|kod|koduyla|sepette/iu.test(text),
    matchedWatchlist: Boolean(watch),
    postedAt: raw.postedAt,
    sourceCount: raw.sourceCount ?? 1,
    hasUrl: Boolean(url),
    sponsored
  });
  const deal = {
    id: raw.id ?? buildDedupeKey({ ...raw, price, url }),
    title: raw.title ?? text.split('\n')[0] ?? 'İsimsiz fırsat',
    description: raw.description ?? raw.text ?? '',
    price,
    currency: raw.currency ?? 'TRY',
    store: raw.store ?? inferStore(url, text),
    category: raw.category ?? watch?.category ?? inferCategory(text),
    url,
    canonicalUrl: url ? canonicalizeUrl(url) : null,
    sourceType: raw.sourceType,
    sourceName: raw.sourceName,
    postedAt: raw.postedAt,
    discoveredAt: raw.discoveredAt ?? new Date().toISOString(),
    watchlistMatch: watch?.name ?? null,
    sponsored,
    affiliateDisclosure: sponsored ? 'Sponsorlu/affiliate sinyali var; skor tarafsızlık için düşürüldü.' : null,
    ...scoring
  };
  return deal;
}

export function isSponsoredDeal(raw) {
  const combined = `${raw.title ?? ''} ${raw.description ?? ''} ${raw.text ?? ''}`.toLocaleLowerCase('tr-TR');
  if (/\b(sponsorlu|sponsored|reklam|affiliate|işbirliği|komisyon)\b/iu.test(combined)) return true;

  const urlValue = raw.url ?? '';
  try {
    const url = new URL(urlValue);
    const params = url.searchParams;
    const suspiciousKeys = ['tag', 'aff', 'affiliate', 'ascsubtag'];
    for (const key of suspiciousKeys) {
      if (params.has(key)) return true;
    }
    for (const [key, value] of params.entries()) {
      const haystack = `${key}=${value}`.toLocaleLowerCase('tr-TR');
      if (/affiliate|sponsor|aff_|partner|referral/.test(haystack)) return true;
    }
  } catch {
    // URL yoksa yalnızca metin sinyalleriyle yetiniriz.
  }

  return Boolean(raw.sponsored || raw.affiliate || raw.sourceCommercial === true);
}

export function matchWatchlist(text, price, watchlists) {
  const lower = String(text ?? '').toLocaleLowerCase('tr-TR');
  return watchlists.find((rule) => {
    const keywords = rule.keywords ?? [];
    const meaningfulKeywords = keywords.filter((kw) => !/^\d+$/.test(String(kw).trim()));
    const include = meaningfulKeywords.some((kw) => keywordMatches(lower, kw));
    const exclude = (rule.excludeKeywords ?? []).some((kw) => keywordMatches(lower, kw));
    const priceOk = !rule.maxPrice || !price || price <= rule.maxPrice;
    return include && !exclude && priceOk;
  }) ?? null;
}

function keywordMatches(text, keyword) {
  const escaped = String(keyword).toLocaleLowerCase('tr-TR').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}([^\\p{L}\\p{N}]|$)`, 'u').test(text);
}

function inferStore(url, text) {
  const haystack = `${url ?? ''} ${text ?? ''}`.toLocaleLowerCase('tr-TR');
  if (haystack.includes('amazon')) return 'Amazon TR';
  if (haystack.includes('trendyol')) return 'Trendyol';
  if (haystack.includes('hepsiburada') || haystack.includes('hb ')) return 'Hepsiburada';
  if (haystack.includes('n11')) return 'N11';
  return 'Bilinmiyor';
}

function inferCategory(text) {
  const lower = String(text ?? '').toLocaleLowerCase('tr-TR');
  if (/gpu|ekran kart|ram|ssd|monitör|klavye|kulaklık|laptop|telefon/.test(lower)) return 'Teknoloji';
  if (/market|deterjan|kahve|gıda|yemek/.test(lower)) return 'Market';
  if (/klozet|priz|fiş|koltuk|vantilatör|ev/.test(lower)) return 'Ev Yaşam';
  return 'Diğer';
}
