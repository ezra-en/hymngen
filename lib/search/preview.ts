import type { icoHymn } from '@/lib/songbook/types';

/**
 * Lyric match previews. FlexSearch stores only ids, so the line that actually
 * matched is recomputed from the Hymn when a content hit is grouped.
 */

const MAX_PREVIEW = 120;
const CONTEXT_BEFORE = 30;
const HIGHLIGHT_MIN_LENGTH = 3;
const REGEXP_SPECIALS = /[.*+?^${}()|[\]\\]/g;

export function queryTerms(query: string): string[] {
	return [
		...new Set(
			query
				.toLowerCase()
				.split(/\s+/)
				.filter((term) => term.length >= 2)
		)
	];
}

/** The verse line that best answers the query, trimmed to a one-line preview. */
export function lyricPreview(hymn: icoHymn, query: string): string | undefined {
	const terms = queryTerms(query);
	if (terms.length === 0) return undefined;

	const phrase = query.trim().toLowerCase();
	let bestScore = 0;
	let bestLine = '';

	for (const verse of hymn.verses) {
		for (const line of verse.lines) {
			const lower = line.toLowerCase();
			let score = 0;

			// An exact phrase is worth far more than scattered words.
			if (phrase.length > 1 && lower.includes(phrase)) score += 100;
			for (const term of terms) if (lower.includes(term)) score += 1;

			if (score > bestScore) {
				bestScore = score;
				bestLine = line;
			}
		}
	}

	return bestScore === 0 ? undefined : trimAround(bestLine.trim(), terms);
}

function trimAround(line: string, terms: string[]): string {
	if (line.length <= MAX_PREVIEW) return line;

	const lower = line.toLowerCase();
	let index = -1;
	for (const term of terms) {
		const at = lower.indexOf(term);
		if (at === -1) continue;
		index = index === -1 ? at : Math.min(index, at);
	}

	const start = Math.max(0, Math.min(index - CONTEXT_BEFORE, line.length - MAX_PREVIEW));
	const end = Math.min(line.length, start + MAX_PREVIEW);

	return `${start > 0 ? '…' : ''}${line.slice(start, end).trim()}${end < line.length ? '…' : ''}`;
}

export interface PreviewSegment {
	text: string;
	match: boolean;
}

function escapeRegExp(value: string): string {
	return value.replace(REGEXP_SPECIALS, '\\$&');
}

/** Split a preview into plain and matched segments for <mark> rendering. */
export function highlightPreview(text: string, terms: string[]): PreviewSegment[] {
	const usable = terms
		.filter((term) => term.length >= HIGHLIGHT_MIN_LENGTH)
		.toSorted((a, b) => b.length - a.length);

	if (usable.length === 0) return [{ text, match: false }];

	const pattern = new RegExp(`(${usable.map(escapeRegExp).join('|')})`, 'gi');
	return text
		.split(pattern)
		.map((part, index) => ({ text: part, match: index % 2 === 1 }))
		.filter((segment) => segment.text !== '');
}
