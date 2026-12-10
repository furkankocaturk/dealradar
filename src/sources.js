import { normalizeTelegramUrl, stripHtml, extractPrice } from './utils.js';

export async function fetchSource(source) {
  if (source.type === 'disabled') return [];
  const url = source.type === 'telegram_public' ? normalizeTelegramUrl(source.url) : source.url;
  const response = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0 Firsat Radari/0.2' },
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw new Error(`${source.name} returned ${response.status}`);
  const body = await response.text();
  if (source.type === 'telegram_public') return parseTelegram(body, source);
  if (source.type === 'rss') return parseRss(body, source);
  if (source.type === 'forum_html') return parseForumHtml(body, source);
  return [];
}

export function parseTelegram(html, source) {
  const blocks = html.match(/<div class="tgme_widget_message[\s\S]*?(?=<div class="tgme_widget_message|<\/main>|$)/g) || [];
  return blocks.slice(-8).map((block) => {
    const url = block.match(/<a class="tgme_widget_message_date" href="([^"]+)"/)?.[1] || source.url;
    const text = block.match(/<div class="tgme_widget_message_text[^\"]*"[^>]*>([\s\S]*?)<\/div>/)?.[1] || '';
    const title = stripHtml(text) || 'Telegram görsel fırsat paylaşımı';
    const date = block.match(/<time[^>]+datetime="([^"]+)"/)?.[1] ?? null;
    return toRawDeal({ title, description: stripHtml(text), url, postedAt: date, source });
  }).filter((deal) => deal.title.length > 5);
}

export function parseRss(xml, source) {
  const items = xml.match(/<item[\s\S]*?<\/item>|<entry[\s\S]*?<\/entry>/g) || [];
  return items.slice(0, 12).map((item) => {
    const title = stripHtml(readTag(item, 'title'));
    const url = stripHtml(readTag(item, 'link')) || item.match(/<link[^>]+href="([^"]+)"/)?.[1] || source.url;
    const description = stripHtml(readTag(item, 'description') || readTag(item, 'summary'));
    const postedAt = stripHtml(readTag(item, 'pubDate') || readTag(item, 'published') || readTag(item, 'updated')) || null;
    return toRawDeal({ title: title || description, description, url, postedAt, source });
  }).filter((deal) => deal.title.length > 5);
}

export function parseForumHtml(html, source) {
  const anchors = [...html.matchAll(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)];
  return anchors.map((match) => ({ url: absolutize(match[1], source.url), title: stripHtml(match[2]) }))
    .filter((item) => item.title.length > 12 && /tl|₺|indirim|fırsat|firsat|kampanya|kupon/i.test(item.title))
    .slice(0, 15)
    .map((item) => toRawDeal({ ...item, source }));
}

function toRawDeal({ title, description = '', url, postedAt = null, source }) {
  const cleanTitle = title || 'Başlıksız fırsat';
  const price = extractPrice(`${cleanTitle} ${description}`);
  return {
    title: cleanTitle,
    description,
    url,
    price,
    currency: price ? 'TRY' : null,
    sourceId: source.id,
    sourceName: source.name,
    sourceType: source.type,
    sourceTrust: source.trust ?? source.trustScore ?? 0.5,
    postedAt
  };
}

function readTag(xml, tag) {
  const match = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return match?.[1]?.replace(/^<!\[CDATA\[/, '').replace(/\]\]>$/, '') || '';
}

function absolutize(href, base) {
  try { return new URL(href, base).toString(); } catch { return href; }
}
