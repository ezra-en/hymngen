import { describe, expect, it } from 'vitest';
import { searchHymns } from '@/lib/search/hymnSearch';

describe('searchHymns', () => {
	it('returns empty groups for an empty query', () => {
		expect(searchHymns('')).toEqual({ byNumber: [], byTitle: [], byContent: [] });
	});

	it('finds hymns by number', () => {
		expect(searchHymns('100').byNumber.map((hymn) => hymn.number)).toContain(100);
	});

	it('finds hymns by title', () => {
		const results = searchHymns('Great Is Thy Faithfulness');
		expect(results.byTitle.map((hymn) => hymn.number)).toContain(100);
	});

	it('finds hymns by lyric phrase', () => {
		const results = searchHymns('strength for today and bright hope');
		expect(results.byContent.map((hymn) => hymn.number)).toContain(100);
	});

	it('never returns the same hymn twice in one group', () => {
		const results = searchHymns('faithfulness');
		for (const group of [results.byNumber, results.byTitle, results.byContent]) {
			const numbers = group.map((hymn) => hymn.number);
			expect(new Set(numbers).size).toBe(numbers.length);
		}
	});
});
