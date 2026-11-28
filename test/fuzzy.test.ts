import { describe, expect, it } from 'vitest';
import { editDistance, matchTitle, tokenize } from '@/lib/search/fuzzy';

describe('tokenize', () => {
	it('lowercases, strips punctuation and splits words', () => {
		expect(tokenize('O Come, All Ye Faithful!')).toEqual(['o', 'come', 'all', 'ye', 'faithful']);
	});

	it('strips diacritics', () => {
		expect(tokenize('Café déjà vu')).toEqual(['cafe', 'deja', 'vu']);
	});
});

describe('editDistance', () => {
	it('is zero for identical strings', () => {
		expect(editDistance('under', 'under')).toBe(0);
	});

	it('counts substitutions, insertions and deletions', () => {
		expect(editDistance('ubder', 'under')).toBe(1);
		expect(editDistance('wigs', 'wings')).toBe(1);
		expect(editDistance('faithfullness', 'faithfulness')).toBe(1);
	});

	it('counts an adjacent transposition as one edit', () => {
		expect(editDistance('udner', 'under')).toBe(1);
	});

	it('honors the ceiling', () => {
		expect(editDistance('abcdef', 'uvwxyz', 1)).toBeGreaterThan(1);
		expect(editDistance('under', 'under', 0)).toBe(0);
	});

	it('handles empty strings', () => {
		expect(editDistance('', 'abc')).toBe(3);
		expect(editDistance('abc', '')).toBe(3);
	});
});

describe('matchTitle', () => {
	const wings = tokenize('Under His Wings');

	it('matches a misspelled content word', () => {
		expect(matchTitle(tokenize('Ubder'), wings)).toEqual({ distance: 1, typo: true });
	});

	it('ignores short function words', () => {
		expect(matchTitle(tokenize('the'), wings)).toBeNull();
	});

	it('reports an exact match as not a typo', () => {
		expect(matchTitle(tokenize('under'), wings)).toEqual({ distance: 0, typo: false });
	});

	it('rejects unrelated words', () => {
		expect(matchTitle(tokenize('zebra'), wings)).toBeNull();
	});

	it('requires every content word to be close', () => {
		expect(matchTitle(tokenize('ubder zebra'), wings)).toBeNull();
	});
});
