export function labelForScore(score) {
  if (score >= 85) return 'Strong Deal';
  if (score >= 70) return 'Good Deal';
  if (score >= 40) return 'Watch';
  return 'Weak';
}

export function scoreDeal(input) {
  const price = Number(input.price ?? 0);
  const targetPrice = Number(input.targetPrice ?? 0);
  const regularPrice = Number(input.regularPrice ?? 0);
  const sourceTrust = clamp(Number(input.sourceTrust ?? 0.5), 0, 1);

  let score = 0;
  const reasons = [];

  if (targetPrice > 0 && price > 0 && price <= targetPrice) {
    const advantage = Math.min(30, Math.round(((targetPrice - price) / targetPrice) * 100 * 2));
    score += 20 + advantage;
    reasons.push(`Hedef fiyatın altında (${targetPrice - price} avantaj)`);
  }

  if (regularPrice > price && price > 0) {
    const discount = Math.round(((regularPrice - price) / regularPrice) * 100);
    const points = Math.min(20, Math.max(0, discount));
    score += points;
    reasons.push(`Yaklaşık %${discount} indirim sinyali`);
  }

  if (input.matchedWatchlist) {
    score += 15;
    reasons.push('Watchlist hedefiyle eşleşiyor');
  }

  const freshness = freshnessPoints(input.postedAt);
  score += freshness;
  if (freshness >= 8) reasons.push('Yeni paylaşım');

  const trustPoints = Math.round(sourceTrust * 10);
  score += trustPoints;
  reasons.push(`Kaynak güveni ${Math.round(sourceTrust * 100)}%`);

  if ((input.sourceCount ?? 1) > 1) {
    score += Math.min(10, (input.sourceCount - 1) * 5);
    reasons.push(`${input.sourceCount} kaynakta görüldü`);
  }

  if (input.hasCoupon) {
    score += 5;
    reasons.push('Kupon/kod sinyali var');
  }

  if (input.sponsored) {
    score -= 25;
    reasons.push('Sponsorlu/affiliate sinyali: skor tarafsızlık için düşürüldü');
  }

  score = clamp(Math.round(score), 0, 100);

  let confidence = 0.25;
  if (price > 0) confidence += 0.2;
  if (input.hasUrl) confidence += 0.2;
  confidence += sourceTrust * 0.25;
  confidence += freshness / 100;
  confidence = clamp(Number(confidence.toFixed(2)), 0, 1);

  return { score, label: labelForScore(score), confidence, reasons };
}

function freshnessPoints(value) {
  const posted = value ? new Date(value).getTime() : 0;
  if (!posted || Number.isNaN(posted)) return 2;
  const hours = (Date.now() - posted) / 36e5;
  if (hours <= 6) return 10;
  if (hours <= 24) return 8;
  if (hours <= 72) return 5;
  return 2;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
