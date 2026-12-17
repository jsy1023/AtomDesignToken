// Did-you-mean suggestions shared by every validation surface —
// composition plans, template files, CLI name input. One edit-distance
// implementation so "buton" suggests "button" identically everywhere
// instead of each validator inventing its own threshold.

/** Nearest registered name by edit distance, for did-you-mean suggestions. */
export function nearestName(input: string, candidates: Iterable<string>): string | null {
  const a = input.toLowerCase();
  let best: string | null = null;
  let bestDist = Infinity;
  for (const candidate of candidates) {
    const b = candidate.toLowerCase();
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 0; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
    }
    // Prefix/substring matches (buton -> button, primar -> primary) count as near.
    const dist = b.startsWith(a) || a.startsWith(b) ? Math.min(dp[a.length][b.length], 2) : dp[a.length][b.length];
    if (dist < bestDist) { bestDist = dist; best = candidate; }
  }
  const threshold = Math.max(2, Math.floor(a.length / 3));
  return bestDist <= threshold ? best : null;
}

export function didYouMean(input: string, candidates: Iterable<string>): string | undefined {
  const near = nearestName(input, candidates);
  return near ? `did you mean "${near}"?` : undefined;
}
