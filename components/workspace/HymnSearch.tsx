'use client';

import { Download, Search } from 'lucide-react';
import type { GroupedHymnResults, HymnMatch } from '@/lib/search/hymnSearch';
import { highlightPreview, queryTerms } from '@/lib/search/preview';
import type { icoHymn } from '@/lib/songbook/types';
import { Input } from '@/components/ui/input';

const GROUPS = [
	{ key: 'byNumber', heading: 'Number' },
	{ key: 'byTitle', heading: 'Title' },
	{ key: 'byContent', heading: 'Lyrics' },
	{ key: 'bySimilarTitle', heading: 'Close matches' }
] as const;

export function HymnSearch({
	query,
	grouped,
	recent,
	onQueryChange,
	onSelect,
	onExport
}: {
	query: string;
	grouped: GroupedHymnResults;
	recent: icoHymn[];
	onQueryChange: (query: string) => void;
	onSelect: (hymn: icoHymn) => void;
	onExport: (hymn: icoHymn) => void;
}) {
	const terms = queryTerms(query);
	const matches =
		grouped.byNumber.length +
		grouped.byTitle.length +
		grouped.byContent.length +
		grouped.bySimilarTitle.length;
	const firstResult =
		grouped.byNumber[0] ?? grouped.byTitle[0] ?? grouped.byContent[0] ?? grouped.bySimilarTitle[0];

	return (
		<div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
			<div className="relative">
				<Search
					className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
					aria-hidden="true"
				/>
				<Input
					type="search"
					value={query}
					onChange={(event) => onQueryChange(event.target.value)}
					onKeyDown={(event) => {
						if (event.key === 'Enter' && firstResult) {
							event.preventDefault();
							onSelect(firstResult.hymn);
						}
					}}
					placeholder="Search number, title, or lyrics…"
					aria-label="Search hymns"
					className="pl-9"
				/>
			</div>

			<div className="-mx-1 max-h-96 overflow-y-auto px-1">
				{query === '' ? (
					recent.length > 0 ? (
						<ResultGroup
							heading="Recent"
							matches={recent.map((hymn) => ({ hymn }))}
							terms={terms}
							onSelect={onSelect}
							onExport={onExport}
						/>
					) : (
						<p className="px-1 py-2 text-xs text-muted-foreground">Recent hymns appear here.</p>
					)
				) : matches === 0 ? (
					<p className="px-1 py-2 text-xs text-muted-foreground">No hymn matches “{query}”.</p>
				) : (
					GROUPS.map(({ key, heading }) => {
						const groupMatches = grouped[key];
						return groupMatches.length > 0 ? (
							<ResultGroup
								key={key}
								heading={heading}
								matches={groupMatches}
								terms={terms}
								onSelect={onSelect}
								onExport={onExport}
							/>
						) : null;
					})
				)}
			</div>
		</div>
	);
}

function ResultGroup({
	heading,
	matches,
	terms,
	onSelect,
	onExport
}: {
	heading: string;
	matches: HymnMatch[];
	terms: string[];
	onSelect: (hymn: icoHymn) => void;
	onExport: (hymn: icoHymn) => void;
}) {
	return (
		<div className="flex flex-col gap-0.5 py-1">
			<p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
				{heading}
			</p>
			{matches.map(({ hymn, preview }) => (
				<div
					key={`${heading}-${hymn.number}`}
					className="group/result flex items-start gap-1 rounded-md hover:bg-muted"
				>
					<button
						type="button"
						onClick={() => onSelect(hymn)}
						className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-md px-2 py-1.5 text-left"
					>
						<span className="flex items-baseline gap-2 text-sm">
							<span className="w-9 shrink-0 tabular-nums text-muted-foreground">{hymn.number}</span>
							<span className="truncate">{hymn.title}</span>
						</span>
						{preview && (
							<span className="line-clamp-2 pl-11 text-xs leading-snug text-muted-foreground">
								<HighlightedText text={preview} terms={terms} />
							</span>
						)}
					</button>
					<button
						type="button"
						onClick={() => onExport(hymn)}
						aria-label={`Export ${hymn.title} PPTX`}
						title="Export PPTX"
						className="mr-1 mt-1 rounded p-1.5 text-muted-foreground opacity-100 transition-opacity hover:text-foreground focus-visible:opacity-100 [@media(hover:hover)_and_(pointer:fine)_and_(min-width:640px)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)_and_(min-width:640px)]:group-hover/result:opacity-100"
					>
						<Download className="h-3.5 w-3.5" aria-hidden="true" />
					</button>
				</div>
			))}
		</div>
	);
}

function HighlightedText({ text, terms }: { text: string; terms: string[] }) {
	return (
		<>
			{highlightPreview(text, terms).map((segment, index) =>
				segment.match ? (
					<mark key={index} className="rounded-sm bg-accent px-0.5 text-accent-foreground">
						{segment.text}
					</mark>
				) : (
					<span key={index}>{segment.text}</span>
				)
			)}
		</>
	);
}
