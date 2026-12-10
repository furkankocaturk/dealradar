import { readFile, writeFile } from 'node:fs/promises';

export async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

export async function writeJson(path, data) {
  await writeFile(path, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

export function stripHtml(value = '') {
  const decodeEntity = (entity) => {
    if (/^#x[0-9a-f]+$/i.test(entity)) return String.fromCodePoint(Number.parseInt(entity.slice(2), 16));
    if (/^#\d+$/.test(entity)) return String.fromCodePoint(Number.parseInt(entity.slice(1), 10));
    return ({ amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' }[entity.toLowerCase()]) || `&${entity};`;
  };

  return value
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&([a-zA-Z]+|#\d+|#x[0-9a-fA-F]+);/g, (_, entity) => decodeEntity(entity))
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeTelegramUrl(url) {
  if (!url) return url;
  return url.includes('t.me/s/') ? url : url.replace('t.me/', 't.me/s/');
}

export function extractPrice(text = '') {
  const normalized = text.replace(/\s+/g, ' ');
  const patterns = [
    /((?:\d{1,3}\.)+\d{3}|\d{3,7})(?:,\d{1,2})?\s*(?:TL|₺|TRY)/i,
    /(?:TL|₺|TRY)\s*((?:\d{1,3}\.)+\d{3}|\d{3,7})(?:,\d{1,2})?/i
  ];
  for (const pattern of patterns) {
    const match = normalized.match(pattern);
    if (match) return Number(match[1].replace(/\./g, '').replace(',', '.'));
  }
  return null;
}

export function inferCategory(text = '', watchlist = []) {
  const lower = text.toLocaleLowerCase('tr-TR');
  const matched = watchlist.find(item => lower.includes(item.keyword.toLocaleLowerCase('tr-TR')));
  if (matched) return matched.category;
  if (/kupon|kod|indirim kodu/i.test(text)) return 'Kupon';
  if (/monitör|monitor|oled|ips|hz/i.test(text)) return 'Monitör';
  if (/ekran kartı|gpu|rtx|radeon|rx\s?\d/i.test(text)) return 'Ekran Kartı';
  if (/telefon|galaxy|iphone|xiaomi/i.test(text)) return 'Telefon';
  if (/laptop|notebook/i.test(text)) return 'Dizüstü';
  return 'Diğer';
}

export function dedupeDeals(deals) {
  const seen = new Set();
  return deals.filter(deal => {
    const key = deal.url || `${deal.sourceName}:${deal.title}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
