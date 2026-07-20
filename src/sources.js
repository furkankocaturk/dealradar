import { normalizeTelegramUrl, stripHtml, extractPrice, inferCategory } from './utils.js';

export async function fetchSource(source, watchlist = []) {
  if (source.type === 'disabled') return [];
  const url = source.type === 'telegram_public' ? normalizeTelegramUrl(source.url) : source.url;
  const response = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 DealRadar/0.1' } });
  if (!response.ok) throw new Error(`${source.name} returned ${response.status}`);
  const body = await response.text();
  if (source.type === 'telegram_public') return parseTelegram(body, source, watchlist);
  if (source.type === 'rss') return parseRss(body, source, watchlist);
  if (source.type === 'forum_html') return parseForumHtml(body, source, watchlist);
  return [];
}

export function parseTelegram(html, source, watchlist = []) {
  const blocks = html.match(/<div class="tgme_widget_message[\s\S]*?(?=<div class="tgme_widget_message|<\/main>|$)/g) || [];
  return blocks.slice(-8).map(block => {
    const link = block.match(/<a class="tgme_widget_message_date" href="([^"]+)"/)?.[1] || source.url;
    const rawText = block.match(/<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/)?.[1] || '';
    const title = stripHtml(rawText) || 'Telegram görsel fırsat paylaşımı';
    return normalizeDeal({ title, url: link, source, watchlist });
  }).filter(d => d.title.length > 5);
}

export function parseRss(xml, source, watchlist = []) {
  const itemRegex = /<item[\s\S]*?<\/item>|<entry[\s\S]*?<\/entry>/g;
  const items = xml.match(itemRegex) || [];
  return items.slice(0, 12).map(item => {
    const title = stripHtml(readTag(item, 'title'));
    const link = stripHtml(readTag(item, 'link')) || item.match(/<link[^>]+href="([^"]+)"/)?.[1] || source.url;
    const description = stripHtml(readTag(item, 'description') || readTag(item, 'summary'));
    return normalizeDeal({ title: title || description, url: link, source, watchlist });
  }).filter(d => d.title.length > 5);
}

export function parseForumHtml(html, source, watchlist = []) {
  const anchors = [...html.matchAll(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)];
  return anchors
    .map(match => ({ href: absolutize(match[1], source.url), title: stripHtml(match[2]) }))
    .filter(item => item.title.length > 12 && /tl|₺|indirim|fırsat|firsat|kampanya|kupon/i.test(item.title))
    .slice(0, 15)
    .map(item => normalizeDeal({ title: item.title, url: item.href, source, watchlist }));
}

function normalizeDeal({ title, url, source, watchlist }) {
  const price = extractPrice(title);
  return {
    title,
    url,
    sourceName: source.name,
    sourceType: source.type,
    sourceTrust: source.trust ?? 0.5,
    price,
    currency: price ? 'TRY' : null,
    category: inferCategory(title, watchlist),
    postedAt: new Date().toISOString()
  };
}

function readTag(xml, tag) {
  const match = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return match?.[1]?.replace(/^<!\[CDATA\[/, '').replace(/\]\]>$/, '') || '';
}

function absolutize(href, base) {
  try { return new URL(href, base).toString(); } catch { return href; }
}
