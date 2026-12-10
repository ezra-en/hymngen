import FlexSearch, { type IndexOptions, type IndexOptionsForDocumentSearch } from 'flexsearch';
import { hymnByNumber, hymns } from '@/lib/songbook/data';
import type { icoHymn } from '@/lib/songbook/types';
import { matchTitle, tokenize } from './fuzzy';
import { lyricPreview } from './preview';

export interface HymnMatch {
	hymn: icoHymn;
	/** The matched lyric line, only present for content matches. */
	preview?: string;
}

export interface GroupedHymnResults {
	byNumber: HymnMatch[];
	byTitle: HymnMatch[];
	byContent: HymnMatch[];
	/** Typo-tolerant title matches, only for titles not already in a group. */
	bySimilarTitle: HymnMatch[];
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

const titleTokensByNumber = new Map<number, string[]>(
	hymns.map((hymn) => [hymn.number, tokenize(hymn.title)])
);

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
 * Search the Songbook, grouping hits by match kind: number, title, lyrics, and
 * close title matches when the query contains a typo. An empty query yields
 * empty groups; the view renders Recent hymns instead.
 */
export function searchHymns(query: string, limit = 15): GroupedHymnResults {
	if (query === '') {
		return { byNumber: [], byTitle: [], byContent: [], bySimilarTitle: [] };
	}

	const results = getIndex().search(query, {
		enrich: true,
		suggest: true,
		limit
	}) as unknown as FieldHits[];

	const grouped: GroupedHymnResults = {
		byNumber: [],
		byTitle: [],
		byContent: [],
		bySimilarTitle: []
	};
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

			if (result.field === 'number') grouped.byNumber.push({ hymn });
			else if (result.field === 'title') grouped.byTitle.push({ hymn });
			else if (result.field === 'verseContent') {
				grouped.byContent.push({ hymn, preview: lyricPreview(hymn, query) });
			}
			seenHymns.add(hymn.number);
		}
	}

	grouped.byContent.sort(
		(a, b) => (contentScores.get(b.hymn.number) ?? 0) - (contentScores.get(a.hymn.number) ?? 0)
	);

	// Typo tolerance is a rescue, not a permanent group. FlexSearch's title hits
	// can be junk (a stop word such as "his" still matches), so compare against
	// the best title hit: a close match only shows when it is strictly better
	// than every title already displayed. Only genuine near-misses (at least one
	// edited word) are candidates.
	const queryTokens = tokenize(query);
	const similarLimit = Math.min(limit, 5);
	const similar: Array<{ hymn: icoHymn; distance: number }> = [];

	for (const hymn of hymns) {
		if (seenHymns.has(hymn.number)) continue;

		const match = matchTitle(queryTokens, titleTokensByNumber.get(hymn.number) ?? []);
		if (!match?.typo) continue;

		similar.push({ hymn, distance: match.distance });
	}

	let titleFloor = Number.POSITIVE_INFINITY;
	for (const { hymn } of grouped.byTitle) {
		const match = matchTitle(queryTokens, titleTokensByNumber.get(hymn.number) ?? []);
		if (match) titleFloor = Math.min(titleFloor, match.distance);
	}

	similar.sort(
		(a, b) =>
			a.distance - b.distance ||
			a.hymn.title.length - b.hymn.title.length ||
			a.hymn.number - b.hymn.number
	);
	grouped.bySimilarTitle = similar
		.filter((entry) => entry.distance < titleFloor)
		.slice(0, similarLimit)
		.map((entry) => ({ hymn: entry.hymn }));

	return grouped;
}
