import FlexSearch, { type IndexOptions, type IndexOptionsForDocumentSearch } from 'flexsearch';
import { hymnByNumber, hymns } from '@/lib/songbook/data';
import type { icoHymn } from '@/lib/songbook/types';

export interface GroupedHymnResults {
	byNumber: icoHymn[];
	byTitle: icoHymn[];
	byContent: icoHymn[];
}

interface IndexedHymn {
	number: number;
	title: string;
	verseContent: string;
}

type FieldDescriptor = IndexOptions<IndexedHymn, false> & {
	field: string;
	/** Valid FlexSearch runtime option, missing from the shipped types. */
	minlength?: number;
};

const fields: FieldDescriptor[] = [
	{ field: 'number', tokenize: 'strict', optimize: true, resolution: 9 },
	{ field: 'title', tokenize: 'forward', optimize: true, resolution: 9 },
	{
		field: 'verseContent',
		tokenize: 'full',
		optimize: true,
		resolution: 9,
		minlength: 3,
		context: { depth: 2, resolution: 9 }
	}
];

type DocumentDescriptor = IndexOptionsForDocumentSearch<IndexedHymn, false> & {
	/** Valid FlexSearch runtime option, missing from the shipped types. */
	suggest?: boolean;
};

const options: DocumentDescriptor = {
	document: { id: 'number', index: fields },
	tokenize: 'reverse',
	suggest: true
};

let index: FlexSearch.Document<IndexedHymn> | undefined;

function getIndex(): FlexSearch.Document<IndexedHymn> {
	if (!index) {
		const created = new FlexSearch.Document<IndexedHymn>(options);
		for (const hymn of hymns) {
			const verseContent = hymn.verses
				.map((verse, position) => `Verse ${position + 1}: ${verse.lines.join(' ')}`)
				.join('\n');
			created.add({ number: hymn.number, title: hymn.title, verseContent });
		}
		index = created;
	}
	return index;
}

function contentScore(hymn: icoHymn, query: string): number {
	const searchTerms = query.toLowerCase().split(' ');
	return hymn.verses.reduce((total, verse) => {
		const content = verse.lines.join(' ').toLowerCase();

		if (content.includes(query.toLowerCase())) return total + 10;
		if (searchTerms.every((term) => content.includes(term))) return total + 5;
		return total + searchTerms.filter((term) => content.includes(term)).length;
	}, 0);
}

/** One field's hits: raw ids when nothing is stored, enriched pairs otherwise. */
interface FieldHits {
	field?: string;
	result: (number | { id: number })[];
}

/**
 * Search the Songbook, grouping hits by match kind: number, title, lyrics.
 * An empty query yields empty groups; the view renders Recent hymns instead.
 */
export function searchHymns(query: string, limit = 15): GroupedHymnResults {
	if (query === '') return { byNumber: [], byTitle: [], byContent: [] };

	const results = getIndex().search(query, {
		enrich: true,
		suggest: true,
		limit
	}) as unknown as FieldHits[];

	const grouped: GroupedHymnResults = { byNumber: [], byTitle: [], byContent: [] };
	const seenHymns = new Set<number>();
	const contentScores = new Map<number, number>();

	for (const result of results) {
		for (const hit of result.result) {
			// Without a stored document, enriched hits are raw ids.
			const id = typeof hit === 'object' ? hit.id : hit;
			const hymn = hymnByNumber.get(id);
			if (!hymn) continue;

			if (result.field === 'verseContent') {
				contentScores.set(hymn.number, contentScore(hymn, query));
			}

			if (seenHymns.has(hymn.number)) continue;

			if (result.field === 'number') grouped.byNumber.push(hymn);
			else if (result.field === 'title') grouped.byTitle.push(hymn);
			else if (result.field === 'verseContent') grouped.byContent.push(hymn);
			seenHymns.add(hymn.number);
		}
	}

	grouped.byContent.sort(
		(a, b) => (contentScores.get(b.number) ?? 0) - (contentScores.get(a.number) ?? 0)
	);

	return grouped;
}
