/**
 * Typo-tolerant title matching. FlexSearch handles prefixes and suggestions but
 * not edits, so this module adds a small Damerau-Levenshtein pass over titles.
 *
 * Pure functions over token arrays; the Songbook index lives in `hymnSearch`.
 */

const MIN_TOKEN_LENGTH = 4;
const WORD = /[\p{L}\p{N}]+/gu;
const COMBINING_MARKS = /[\u0300-\u036f]/g;

/** Lowercase, strip diacritics, and split on anything that is not a word. */
export function tokenize(text: string): string[] {
	return text.normalize('NFKD').replace(COMBINING_MARKS, '').toLowerCase().match(WORD) ?? [];
}

/**
 * Optimal-string-alignment distance (Levenshtein plus adjacent transpositions)
 * with an early exit once every path exceeds `max`.
 */
export function editDistance(a: string, b: string, max = Number.POSITIVE_INFINITY): number {
	if (a === b) return 0;
	if (Math.abs(a.length - b.length) > max) return max + 1;
	if (a.length === 0) return b.length;
	if (b.length === 0) return a.length;

	let prevPrev = Array.from({ length: b.length + 1 }, () => 0);
	let prev = Array.from({ length: b.length + 1 }, (_, index) => index);

	for (let i = 1; i <= a.length; i++) {
		const current = Array.from({ length: b.length + 1 }, () => 0);
		current[0] = i;
		let rowMin = i;

		for (let j = 1; j <= b.length; j++) {
			const substitution = prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
			let value = Math.min(prev[j] + 1, current[j - 1] + 1, substitution);

			if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
				value = Math.min(value, prevPrev[j - 2] + 1);
			}

			current[j] = value;
			if (value < rowMin) rowMin = value;
		}

		if (rowMin > max) return max + 1;

		prevPrev = prev;
		prev = current;
	}

	return prev[b.length];
}

/** How far a query token may be from a title token of the same length class. */
function allowedDistance(token: string): number {
	return token.length >= 8 ? 2 : 1;
}

export interface TitleMatch {
	/** Sum of the best per-token distances. */
	distance: number;
	/** True when at least one query token was actually misspelled. */
	typo: boolean;
}

/**
 * Match a query against a title token-wise. Short words ("the", "is") are
 * ignored so they cannot flood the results; every content word must be within
 * its edit budget of some title word.
 *
 * Returns null when the title is not a close match.
 */
export function matchTitle(queryTokens: string[], titleTokens: string[]): TitleMatch | null {
	const content = queryTokens.filter((token) => token.length >= MIN_TOKEN_LENGTH);
	if (content.length === 0) return null;

	let distance = 0;
	let typo = false;

	for (const token of content) {
		const max = allowedDistance(token);
		let best = Number.POSITIVE_INFINITY;

		for (const candidate of titleTokens) {
			best = Math.min(best, editDistance(token, candidate, max));
			if (best === 0) break;
		}

		if (best > max) return null;

		distance += best;
		if (best > 0) typo = true;
	}

	return { distance, typo };
}
