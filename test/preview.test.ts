import { describe, expect, it } from 'vitest';
import { highlightPreview, lyricPreview, queryTerms } from '@/lib/search/preview';
import { hymns } from '@/lib/songbook/data';
import type { icoHymn } from '@/lib/songbook/types';

const greatIsThyFaithfulness = hymns.find((hymn) => hymn.number === 100)!;

describe('queryTerms', () => {
	it('lowercases, dedupes and drops one-letter noise', () => {
		expect(queryTerms('Strength for TODAY and today')).toEqual(['strength', 'for', 'today', 'and']);
	});
});

describe('lyricPreview', () => {
	it('returns the line containing the phrase', () => {
		const preview = lyricPreview(greatIsThyFaithfulness, 'strength for today');
		expect(preview).toContain('Strength for today and bright hope for tomorrow');
	});

	it('falls back to the line with the most query words', () => {
		const preview = lyricPreview(greatIsThyFaithfulness, 'morning mercies');
		expect(preview).toContain('Morning by morning new mercies I see');
	});

	it('returns undefined when no line contains the query', () => {
		expect(lyricPreview(greatIsThyFaithfulness, 'zzzz')).toBeUndefined();
	});

	it('returns undefined for an empty query', () => {
		expect(lyricPreview(greatIsThyFaithfulness, '')).toBeUndefined();
	});

	it('trims a long line around the first match', () => {
		const longHymn = {
			number: 0,
			title: 'Test',
			info: [],
			verses: [
				{
					type: 'Verse',
					verseNo: '1',
					lines: [`${'word '.repeat(30)}needle ${'tail '.repeat(30)}`]
				}
			]
		} as icoHymn;

		const preview = lyricPreview(longHymn, 'needle');

		expect(preview).toContain('needle');
		expect(preview?.startsWith('…')).toBe(true);
		expect(preview?.endsWith('…')).toBe(true);
		expect(preview!.length).toBeLessThanOrEqual(123);
	});
});

describe('highlightPreview', () => {
	it('marks matched words and keeps the rest plain', () => {
		expect(highlightPreview('Great is Thy faithfulness', ['faithfulness'])).toEqual([
			{ text: 'Great is Thy ', match: false },
			{ text: 'faithfulness', match: true }
		]);
	});

	it('matches case-insensitively and prefers the longest term', () => {
		expect(highlightPreview('Great is Thy faithfulness', ['faith', 'faithfulness'])).toEqual([
			{ text: 'Great is Thy ', match: false },
			{ text: 'faithfulness', match: true }
		]);
	});

	it('ignores two-letter terms', () => {
		expect(highlightPreview('Morning by morning', ['by'])).toEqual([
			{ text: 'Morning by morning', match: false }
		]);
	});
});
