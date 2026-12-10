const TRACKING_PARAMS = new Set([
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
  'fbclid', 'gclid', 'yclid', 'mc_cid', 'mc_eid', 'ref', 'tag', 'ascsubtag',
  'aff', 'affiliate'
]);

const PRIVATE_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1']);

export function isSafePublicUrl(value) {
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return false;
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) return false;
  const host = parsed.hostname.toLowerCase();
  if (PRIVATE_HOSTS.has(host) || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.lan')) return false;
  if (isPrivateIPv4(host)) return false;
  return true;
}

function isPrivateIPv4(host) {
  const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const [a, b] = m.slice(1).map(Number);
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 169 && b === 254) return true;
  return false;
}

export function canonicalizeUrl(value) {
  if (!isSafePublicUrl(value)) return null;
  const url = new URL(value);
  url.hash = '';
  url.hostname = url.hostname.toLowerCase();
  if (url.protocol === 'http:') url.protocol = 'https:';

  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING_PARAMS.has(key.toLowerCase()) || key.toLowerCase().startsWith('utm_')) {
      url.searchParams.delete(key);
    }
  }

  const asin = extractAmazonAsin(url);
  if (asin) return `${url.protocol}//${url.hostname}/dp/${asin}`;

  const text = url.toString();
  return text.endsWith('/') && url.pathname !== '/' ? text.slice(0, -1) : text;
}

function extractAmazonAsin(url) {
  if (!/(^|\.)amazon\./i.test(url.hostname)) return null;
  const match = url.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
  return match ? match[1].toUpperCase() : null;
}

export function extractUrls(text) {
  return [...String(text ?? '').matchAll(/\bhttps?:\/\/[^\s<>)\]"']+/gi)]
    .map((m) => m[0].replace(/[.,;)\]]+$/g, ''))
    .filter(isSafePublicUrl);
}
