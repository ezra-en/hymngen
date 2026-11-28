'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { getSongNum, getSongbookPrefix } from '@/lib/songbook/data';
import { exportFileName, exportSong } from '@/lib/songbook/render';
import type { icoHymn } from '@/lib/songbook/types';
import { searchHymns } from '@/lib/search/hymnSearch';
import { listRecent, recordRecent } from '@/lib/recent';
import { EmptyDeck } from './EmptyDeck';
import { HymnPicker } from './HymnPicker';
import { HymnSearch } from './HymnSearch';
import { SlideDeck } from './SlideDeck';

export function Workspace() {
	const [songNumber, setSongNumber] = useState(0);
	const [numberInput, setNumberInput] = useState('');
	const [query, setQuery] = useState('');
	const [recentNumbers, setRecentNumbers] = useState<number[]>([]);
	const [exporting, setExporting] = useState(false);

	const hymn = useMemo(() => getSongNum(songNumber), [songNumber]);
	const grouped = useMemo(() => searchHymns(query), [query]);
	const recent = useMemo(
		() =>
			recentNumbers
				.map((number) => getSongNum(number))
				.filter((candidate): candidate is icoHymn => candidate !== undefined),
		[recentNumbers]
	);

	useEffect(() => {
		listRecent()
			.then(setRecentNumbers)
			.catch(() => setRecentNumbers([]));
	}, []);

	async function selectHymn(next: icoHymn) {
		setSongNumber(next.number);
		setNumberInput(String(next.number));
		setQuery('');

		// Recents are a convenience: a storage failure must not block selection.
		try {
			await recordRecent(next);
			setRecentNumbers(await listRecent());
		} catch (error) {
			console.error(error);
		}
	}

	async function exportHymn(target: icoHymn) {
		const fileName = exportFileName(target, getSongbookPrefix(), new Date());
		setExporting(true);
		const loadingId = toast.loading(`Generating ${fileName}.pptx`, {
			description: 'Building the slide deck…'
		});

		try {
			await exportSong(target);
			toast.success('Presentation ready', { id: loadingId, description: `${fileName}.pptx` });
		} catch (error) {
			console.error(error);
			toast.error('Could not generate the PPTX.', { id: loadingId });
		} finally {
			setExporting(false);
		}
	}

	return (
		<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
			<div className="flex min-w-0 flex-col gap-4">
				<HymnPicker
					value={numberInput}
					hymn={hymn}
					exporting={exporting}
					onValueChange={setNumberInput}
					onSelect={selectHymn}
					onExport={() => {
						if (hymn) void exportHymn(hymn);
					}}
				/>
				<HymnSearch
					query={query}
					grouped={grouped}
					recent={recent}
					onQueryChange={setQuery}
					onSelect={selectHymn}
					onExport={(target) => void exportHymn(target)}
				/>
			</div>

			<div className="min-w-0 lg:sticky lg:top-24">
				{hymn ? (
					<SlideDeck
						hymn={hymn}
						exporting={exporting}
						onExport={() => void exportHymn(hymn)}
						onSelectHymn={selectHymn}
					/>
				) : (
					<EmptyDeck />
				)}
			</div>
		</div>
	);
}
