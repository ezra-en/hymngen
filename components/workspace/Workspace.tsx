'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { getSongNum, getSongbookPrefix } from '@/lib/songbook/data';
import { exportSong } from '@/lib/songbook/render';
import type { icoHymn } from '@/lib/songbook/types';
import { searchHymns } from '@/lib/search/hymnSearch';
import { listRecent, recordRecent } from '@/lib/recent';
import { SlideDeck } from './SlideDeck';

export function Workspace() {
	const [songNumber, setSongNumber] = useState(0);
	const [query, setQuery] = useState('');
	const [recent, setRecent] = useState<icoHymn[]>([]);

	const hymn = useMemo(() => getSongNum(songNumber), [songNumber]);
	const grouped = useMemo(() => searchHymns(query), [query]);
	const hasResults =
		grouped.byNumber.length + grouped.byTitle.length + grouped.byContent.length > 0;

	useEffect(() => {
		listRecent().then(setRecent);
	}, []);

	async function selectHymn(next: icoHymn) {
		setSongNumber(next.number);
		setQuery('');
		await recordRecent(next);
		setRecent(await listRecent());
	}

	async function generate() {
		if (!hymn) return;
		toast(`Generating ${getSongbookPrefix()}${hymn.number} PPTX`);
		try {
			await exportSong(hymn);
		} catch (error) {
			console.error(error);
			toast.error('Could not generate the PPTX.');
		}
	}

	return (
		<>
			<div className="flex flex-col gap-1.5">
				<label htmlFor="song-number" className="text-sm font-medium">
					Song Number
				</label>
				<div className="flex flex-row gap-3">
					<input
						id="song-number"
						type="number"
						value={songNumber || ''}
						onChange={(event) => setSongNumber(Number(event.target.value))}
						placeholder="e.g. 100"
						className="w-28 rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm"
					/>
					<button
						type="button"
						disabled={!hymn}
						onClick={generate}
						className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm disabled:opacity-50"
					>
						{hymn ? `Download ${hymn.title}.pptx` : 'Enter Song #'}
					</button>
				</div>
			</div>

			<div className="flex flex-col gap-2 rounded-md border border-neutral-200 bg-white p-3">
				<input
					type="search"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					placeholder="Search songs..."
					className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
				/>

				{query === '' && recent.length > 0 && (
					<HymnGroup heading="Recent" hymns={recent} onSelect={selectHymn} />
				)}

				{query !== '' && !hasResults && <p className="text-sm text-neutral-500">No song found.</p>}

				{grouped.byNumber.length > 0 && (
					<HymnGroup heading="By Number" hymns={grouped.byNumber} onSelect={selectHymn} />
				)}
				{grouped.byTitle.length > 0 && (
					<HymnGroup heading="By Title" hymns={grouped.byTitle} onSelect={selectHymn} />
				)}
				{grouped.byContent.length > 0 && (
					<HymnGroup heading="In Lyrics" hymns={grouped.byContent} onSelect={selectHymn} />
				)}
			</div>

			{hymn && <SlideDeck key={hymn.number} hymn={hymn} />}
		</>
	);
}

function HymnGroup({
	heading,
	hymns,
	onSelect
}: {
	heading: string;
	hymns: icoHymn[];
	onSelect: (hymn: icoHymn) => void;
}) {
	return (
		<div className="flex flex-col gap-1">
			<p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">{heading}</p>
			{hymns.map((hymn) => (
				<button
					key={`${heading}-${hymn.number}`}
					type="button"
					onClick={() => onSelect(hymn)}
					className="rounded px-2 py-1 text-left text-sm hover:bg-neutral-100"
				>
					{hymn.number}: {hymn.title}
				</button>
			))}
		</div>
	);
}
