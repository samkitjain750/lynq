/** Suggest similar usernames (case-insensitive + edit distance). */
export function suggestUsernames(query: string, profiles: string[], limit = 3): string[] {
  const q = query.trim();
  if (!q || profiles.length === 0) return [];

  const lower = q.toLowerCase();
  const scored = profiles
    .filter((p) => p.toLowerCase() !== lower)
    .map((name) => ({
      name,
      score: similarityScore(lower, name.toLowerCase()),
    }))
    .filter((x) => x.score >= 0.45)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((x) => x.name);
}

function similarityScore(a: string, b: string): number {
  if (a === b) return 1;
  if (b.includes(a) || a.includes(b)) return 0.85;
  const dist = levenshtein(a, b);
  const maxLen = Math.max(a.length, b.length, 1);
  return 1 - dist / maxLen;
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}
