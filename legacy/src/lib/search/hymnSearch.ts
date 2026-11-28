import FlexSearch, {
	type IndexOptions,
	type IndexOptionsForDocumentSearch
} from 'flexsearch';
import { hymns } from '$lib/songbook/parsers';
import type { icoHymn } from '$lib/songbook/types';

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

const EMPTY: GroupedHymnResults = { byNumber: [], byTitle: [], byContent: [] };

const byNumber = new Map<number, icoHymn>(hymns.map((hymn) => [hymn.number, hymn]));

type FieldDescriptor = IndexOptions<IndexedHymn, false> & {
	field: string;
	/** Valid FlexSearch runtime option, missing from the shipped types. */
	minlength?: number;
};

// Create an optimized index for different search types
const fields: FieldDescriptor[] = [
	{
		field: 'number',
		tokenize: 'strict',
		optimize: true,
		resolution: 9
	},
	{
		field: 'title',
		tokenize: 'forward',
		optimize: true,
		resolution: 9
	},
	{
		field: 'verseContent',
		tokenize: 'full',
		optimize: true,
		resolution: 9,
		minlength: 3,
		context: {
			depth: 2,
			resolution: 9
		}
	}
];

type DocumentDescriptor = IndexOptionsForDocumentSearch<IndexedHymn, false> & {
	/** Valid FlexSearch runtime option, missing from the shipped types. */
	suggest?: boolean;
};

const options: DocumentDescriptor = {
	document: {
		id: 'number',
		index: fields
	},
	tokenize: 'reverse',
	suggest: true
};

const index = new FlexSearch.Document<IndexedHymn>(options);

// Process hymns and add to index
for (const hymn of hymns) {
	// Combine all verse content for full-text search with verse numbers
	const verseContent = hymn.verses
		.map((verse, idx) => `Verse ${idx + 1}: ${verse.lines.join(' ')}`)
		.join('\n');

	index.add({
		number: hymn.number,
		title: hymn.title,
		verseContent
	});
}

function contentScore(hymn: icoHymn, query: string): number {
	const searchTerms = query.toLowerCase().split(' ');
	return hymn.verses.reduce((total, verse) => {
		const content = verse.lines.join(' ').toLowerCase();

		// Exact phrase match gets highest score
		if (content.includes(query.toLowerCase())) {
			return total + 10;
		}

		// All words in order but not consecutive still good
		if (searchTerms.every((term) => content.includes(term))) {
			return total + 5;
		}

		// Individual word matches get lower score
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
	if (query === '') {
		return { ...EMPTY };
	}

	// Search across all fields
	const results = index.search(query, {
		enrich: true,
		suggest: true,
		limit
	}) as unknown as FieldHits[];

	const grouped: GroupedHymnResults = {
		byNumber: [],
		byTitle: [],
		byContent: []
	};

	const seenHymns = new Set<number>();
	const contentScores = new Map<number, number>();

	results.forEach((result) => {
		result.result.forEach((hit) => {
		// Without a stored document, enriched hits are raw ids.
		const id = typeof hit === 'object' ? hit.id : hit;
			const hymn = byNumber.get(id);
			if (!hymn) return;

			if (result.field === 'verseContent') {
				contentScores.set(hymn.number, contentScore(hymn, query));
			}

			if (!seenHymns.has(hymn.number)) {
				if (result.field === 'number') {
					grouped.byNumber.push(hymn);
				} else if (result.field === 'title') {
					grouped.byTitle.push(hymn);
				} else if (result.field === 'verseContent') {
					grouped.byContent.push(hymn);
				}
				seenHymns.add(hymn.number);
			}
		});
	});

	// Sort content results by relevance score
	grouped.byContent.sort((a, b) => {
		return (contentScores.get(b.number) || 0) - (contentScores.get(a.number) || 0);
	});

	return grouped;
}
