const PRICE_PATTERNS = [
  /(?:sepette|kupon(?:la)?|kod(?:uyla)?|son fiyat|net|yerine)\D{0,40}(\d{1,3}(?:[.\s]\d{3})*(?:,\d{1,2})?|\d+(?:,\d{1,2})?)\s*(?:₺|tl|try|lira)?/giu,
  /(\d{1,3}(?:[.\s]\d{3})+(?:,\d{1,2})?|\d+(?:,\d{1,2})?)\s*(?:₺|tl|try|lira)/giu,
  /₺\s*(\d{1,3}(?:[.\s]\d{3})*(?:,\d{1,2})?|\d+(?:,\d{1,2})?)/giu
];

export function normalizePrice(value) {
  if (value === null || value === undefined) return null;
  const raw = String(value)
    .toLowerCase('tr-TR')
    .replace(/₺|tl|try|lira/g, '')
    .replace(/[^\d,\.\s]/g, '')
    .trim();

  if (!raw) return null;

  const compact = raw.replace(/\s+/g, '');
  let normalized;
  if (compact.includes(',') && compact.includes('.')) {
    normalized = compact.replace(/\./g, '').replace(',', '.');
  } else if (compact.includes(',')) {
    normalized = compact.replace(',', '.');
  } else {
    normalized = compact.replace(/\./g, '');
  }

  const number = Number.parseFloat(normalized);
  return Number.isFinite(number) ? number : null;
}

export function extractPrices(text) {
  const input = String(text ?? '');
  const prices = [];
  for (const pattern of PRICE_PATTERNS) {
    pattern.lastIndex = 0;
    for (const match of input.matchAll(pattern)) {
      const amount = normalizePrice(match[1]);
      if (amount && amount > 0) prices.push({ amount, index: match.index ?? 0, raw: match[0] });
    }
  }
  return dedupePrices(prices);
}

function dedupePrices(prices) {
  const seen = new Set();
  return prices.filter((entry) => {
    const key = `${entry.amount}:${entry.index}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function extractBestPrice(text) {
  const input = String(text ?? '');
  const prices = extractPrices(input);
  if (prices.length === 0) return null;

  const yerineMatch = input.match(/(\d{1,3}(?:[.\s]\d{3})*(?:,\d{1,2})?)\s*(?:₺|tl)?\s*(?:yerine|den|→|-)\s*(\d{1,3}(?:[.\s]\d{3})*(?:,\d{1,2})?)\s*(?:₺|tl)/iu);
  if (yerineMatch) return normalizePrice(yerineMatch[2]);

  const preferred = prices.find((entry) => /sepette|kupon|kod|son fiyat|net/iu.test(entry.raw));
  if (preferred) return preferred.amount;

  return Math.min(...prices.map((entry) => entry.amount));
}
