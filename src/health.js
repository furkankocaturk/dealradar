import { normalizeTelegramUrl } from './utils.js';

function withTimeout(ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('timeout')), ms);
  return { signal: controller.signal, cancel: () => clearTimeout(timer) };
}

function resolveSourceUrl(source) {
  return source.type === 'telegram_public'
    ? normalizeTelegramUrl(source.url)
    : source.url;
}

export async function checkSourceHealth(sources, { timeoutMs = 8000 } = {}) {
  const results = [];

  for (const source of sources) {
    if (source.type === 'disabled') {
      results.push({
        id: source.id,
        name: source.name,
        type: source.type,
        url: source.url,
        status: 'devre dışı',
        httpStatus: null,
        ms: 0,
        note: source.health === 'disabled_404'
          ? '404 nedeniyle devre dışı'
          : source.health === 'fixed_from_broken_rss'
            ? 'bozuk RSS\'ten düzeltildi'
            : source.health || 'devre dışı'
      });
      continue;
    }

    const url = resolveSourceUrl(source);
    const started = performance.now();
    const { signal, cancel } = withTimeout(timeoutMs);

    try {
      const response = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        headers: { 'user-agent': 'Mozilla/5.0 Firsat Radari/0.1 source-health' },
        signal
      });

      results.push({
        id: source.id,
        name: source.name,
        type: source.type,
        url,
        status: response.ok ? 'tamam' : 'uyarı',
        httpStatus: response.status,
        ms: Math.round(performance.now() - started),
        note: response.ok ? 'erişilebilir' : `http_${response.status}`
      });
    } catch (error) {
      results.push({
        id: source.id,
        name: source.name,
        type: source.type,
        url,
        status: 'hata',
        httpStatus: null,
        ms: Math.round(performance.now() - started),
        note: error?.name === 'AbortError' ? 'zaman aşımı' : error.message
      });
    } finally {
      cancel();
    }
  }

  return results;
}

export function summarizeSourceHealth(results) {
  return {
    generatedAt: new Date().toISOString(),
    total: results.length,
    ok: results.filter(r => r.status === 'tamam').length,
    warn: results.filter(r => r.status === 'uyarı').length,
    fail: results.filter(r => r.status === 'hata').length,
    disabled: results.filter(r => r.status === 'devre dışı').length,
    results
  };
}

export function printSourceHealth(summary) {
  console.log(`Kaynak sağlığı - ${summary.generatedAt}`);
  console.log(`Tamam: ${summary.ok} | Uyarı: ${summary.warn} | Hata: ${summary.fail} | Devre dışı: ${summary.disabled}`);
  for (const item of summary.results) {
    const prefix = item.status === 'tamam' ? '✓' : item.status === 'uyarı' ? '!' : item.status === 'devre dışı' ? '-' : '✗';
    console.log(`${prefix} ${item.name} [${item.type}] - ${item.status}${item.httpStatus ? ` (${item.httpStatus})` : ''} - ${item.ms}ms`);
    if (item.note) console.log(`  ${item.note}`);
  }
}