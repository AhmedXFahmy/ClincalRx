/**
 * fuzzySearch.ts
 * Implements a Levenshtein-distance based fuzzy matching algorithm on the client side
 * to support search queries with spelling mistakes and typos.
 */

/**
 * Calculates the Levenshtein distance between two strings.
 */
export function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];

  for (let i = 0; i <= a.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= b.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1, // deletion
        matrix[i][j - 1] + 1, // insertion
        matrix[i - 1][j - 1] + cost // substitution
      );
    }
  }

  return matrix[a.length][b.length];
}

/**
 * Normalizes a string for search by trimming, lowercasing, and replacing dashes/underscores with spaces.
 */
export function normalizeSearchString(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .replace(/[-_]/g, ' ')
    .replace(/\s+/g, ' ');
}

/**
 * Determines if a query fuzzy-matches a candidate string.
 * It split-tokenizes the query and checks if all query words can be matched
 * (either as substrings or with a low Levenshtein edit distance) to some word in the candidate.
 */
export function fuzzyMatch(candidate: string, query: string): boolean {
  const normQuery = normalizeSearchString(query);
  const normCandidate = normalizeSearchString(candidate);

  if (!normQuery) return true;
  if (!normCandidate) return false;

  // Direct substring match is always a match
  if (normCandidate.includes(normQuery)) {
    return true;
  }

  const queryWords = normQuery.split(' ').filter(Boolean);
  const candidateWords = normCandidate.split(' ').filter(Boolean);

  // Every word in the query must match some word in the candidate
  return queryWords.every((qw) => {
    // 1. Direct prefix or substring match on any word
    if (candidateWords.some((cw) => cw.includes(qw) || qw.includes(cw))) {
      return true;
    }

    // 2. Short queries (less than 3 chars) must be exact
    if (qw.length < 3) {
      return false;
    }

    // 3. Levenshtein edit distance check
    // Allow edit distance of 1 for 3-4 letter words, and 2 for 5+ letter words
    const maxAllowedDistance = qw.length <= 4 ? 1 : 2;

    return candidateWords.some((cw) => {
      // Calculate distance
      const dist = levenshteinDistance(cw, qw);
      return dist <= maxAllowedDistance;
    });
  });
}
