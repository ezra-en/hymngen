import { describe, expect, it } from 'vitest';
import { searchHymns } from '@/lib/search/hymnSearch';

describe('searchHymns', () => {
	it('returns empty groups for an empty query', () => {
		expect(searchHymns('')).toEqual({
			byNumber: [],
			byTitle: [],
			byContent: [],
			bySimilarTitle: []
		});
	});

	it('finds hymns by number', () => {
		expect(searchHymns('100').byNumber.map((match) => match.hymn.number)).toContain(100);
	});

	it('finds hymns by title', () => {
		const results = searchHymns('Great Is Thy Faithfulness');
		expect(results.byTitle.map((match) => match.hymn.number)).toContain(100);
	});

	it('finds hymns by lyric phrase', () => {
		const results = searchHymns('strength for today and bright hope');
		expect(results.byContent.map((match) => match.hymn.number)).toContain(100);
	});

	it('includes the matched lyric line as a preview', () => {
		const match = searchHymns('strength for today and bright hope').byContent.find(
			(candidate) => candidate.hymn.number === 100
		);

		expect(match?.preview).toContain('Strength for today and bright hope for tomorrow');
	});

	it('only attaches previews to lyric matches', () => {
		expect(searchHymns('100').byNumber[0].preview).toBeUndefined();
		expect(searchHymns('Great Is Thy Faithfulness').byTitle[0].preview).toBeUndefined();
	});

	it('never returns the same hymn twice in one group', () => {
		const results = searchHymns('faithfulness');
		for (const group of [
			results.byNumber,
			results.byTitle,
			results.byContent,
			results.bySimilarTitle
		]) {
			const numbers = group.map((match) => match.hymn.number);
			expect(new Set(numbers).size).toBe(numbers.length);
		}
	});

	it('offers close title matches when a word is misspelled', () => {
		const results = searchHymns('Ubder');
		expect(results.byTitle).toHaveLength(0);
		expect(results.bySimilarTitle.map((match) => match.hymn.number)).toContain(529);
	});

	it('handles an inserted-letter typo', () => {
		expect(searchHymns('faithfullness').bySimilarTitle.map((match) => match.hymn.number)).toContain(
			100
		);
	});

	it('handles a dropped-letter typo', () => {
		expect(searchHymns('wigs').bySimilarTitle.map((match) => match.hymn.number)).toContain(529);
	});

	it('does not add close matches when a title already matches', () => {
		expect(searchHymns('love').bySimilarTitle).toEqual([]);
	});

	it('lists each hymn at most once across all groups', () => {
		for (const query of ['Ubder', 'faithfullness', 'love', '100']) {
			const results = searchHymns(query);
			const numbers = [
				...results.byNumber,
				...results.byTitle,
				...results.byContent,
				...results.bySimilarTitle
			].map((match) => match.hymn.number);

			expect(new Set(numbers).size, query).toBe(numbers.length);
		}
	});
});
