import { describe, it, expect } from 'vitest';
import { searchHymns } from './hymnSearch';

describe('searchHymns', () => {
	it('returns empty groups for an empty query', () => {
		expect(searchHymns('')).toEqual({ byNumber: [], byTitle: [], byContent: [] });
	});

	it('finds hymns by number', () => {
		const results = searchHymns('100');
		expect(results.byNumber.map((h) => h.number)).toContain(100);
	});

	it('finds hymns by title', () => {
		const results = searchHymns('Great Is Thy Faithfulness');
		expect(results.byTitle.map((h) => h.number)).toContain(100);
	});

	it('finds hymns by lyric phrase', () => {
		const results = searchHymns('strength for today and bright hope');
		const numbers = results.byContent.map((h) => h.number);
		expect(numbers).toContain(100);
	});

	it('never returns the same hymn twice in one group', () => {
		const results = searchHymns('faithfulness');
		for (const group of [results.byNumber, results.byTitle, results.byContent]) {
			const numbers = group.map((h) => h.number);
			expect(new Set(numbers).size).toBe(numbers.length);
		}
	});
});
