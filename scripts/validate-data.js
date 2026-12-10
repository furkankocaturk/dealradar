import { readFileSync } from 'node:fs';
import { normalizeDataset } from '../src/pipeline.js';
import { isSafePublicUrl } from '../src/core/url.js';

function readArray(path) {
  const data = JSON.parse(readFileSync(path, 'utf8'));
  if (!Array.isArray(data) || data.length === 0) throw new Error(`${path} boş veya dizi değil`);
  console.log(`${path}: OK (${data.length})`);
  return data;
}

const sources = readArray('data/sources.json');
const watchlists = readArray('data/watchlists.json');
const sampleDeals = readArray('data/sample-deals.json');
const deals = readArray('data/deals.json');

assertUnique(sources, 'id', 'data/sources.json');
for (const source of sources) {
  if (!source.name || !source.type || !isSafePublicUrl(source.url)) {
    throw new Error(`Geçersiz kaynak kaydı: ${source.id ?? source.name ?? '(isimsiz)'}`);
  }
}
for (const rule of watchlists) {
  if (!rule.name || !Array.isArray(rule.keywords) || rule.keywords.length === 0) {
    throw new Error(`Geçersiz takip kuralı: ${rule.name ?? '(isimsiz)'}`);
  }
}

for (const [path, rows] of [['data/deals.json', deals], ['data/sample-deals.json', sampleDeals]]) {
  const normalized = normalizeDataset(rows, watchlists);
  if (normalized.length !== rows.length) throw new Error(`${path}: yinelenen fırsat anahtarı var`);
  for (const deal of normalized) {
    if (!deal.title || (deal.url && !isSafePublicUrl(deal.url))) {
      throw new Error(`${path}: geçersiz fırsat bağlantısı veya başlığı`);
    }
  }
  console.log(`${path}: ortak pipeline OK (${normalized.length} fırsat)`);
}

function assertUnique(rows, key, path) {
  const values = rows.map((row) => row[key]);
  if (values.some((value) => !value) || new Set(values).size !== values.length) {
    throw new Error(`${path}: eksik veya yinelenen ${key}`);
  }
}
