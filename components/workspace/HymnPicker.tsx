'use client';

import type { FormEvent } from 'react';
import { Download, Hash } from 'lucide-react';
import { toast } from 'sonner';
import { getSongNum, getSongbookPrefix } from '@/lib/songbook/data';
import type { icoHymn } from '@/lib/songbook/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Panel } from '@/components/ui/panel';

export function HymnPicker({
	value,
	hymn,
	exporting,
	onValueChange,
	onSelect,
	onExport
}: {
	value: string;
	hymn: icoHymn | undefined;
	exporting: boolean;
	onValueChange: (value: string) => void;
	onSelect: (hymn: icoHymn) => void;
	onExport: () => void;
}) {
	function submit(event: FormEvent) {
		event.preventDefault();

		const number = Number.parseInt(value, 10);
		if (!Number.isFinite(number)) {
			toast.error('Enter a hymn number first.');
			return;
		}

		const found = getSongNum(number);
		if (!found) {
			toast.error(`Hymn ${number} is not in the SDA Hymnal.`);
			return;
		}

		onSelect(found);
	}

	return (
		<Panel title="Hymn" description="Jump straight to a number, or search below.">
			<form onSubmit={submit} className="flex gap-2">
				<div className="relative flex-1">
					<Hash
						className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
						aria-hidden="true"
					/>
					<Input
						inputMode="numeric"
						autoComplete="off"
						placeholder="e.g. 100"
						value={value}
						onChange={(event) => onValueChange(event.target.value.replace(/\D/g, ''))}
						aria-label="Hymn number"
						className="pl-9 tabular-nums"
					/>
				</div>
				<Button type="submit" disabled={value === ''}>
					Go
				</Button>
			</form>

			{hymn ? (
				<div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/50 p-3">
					<div className="flex flex-col gap-0.5">
						<span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground tabular-nums">
							{getSongbookPrefix()}
							{hymn.number}
						</span>
						<span className="text-sm font-semibold leading-snug">{hymn.title}</span>
					</div>
					<Button variant="secondary" size="sm" onClick={onExport} disabled={exporting}>
						<Download className="h-4 w-4" aria-hidden="true" />
						{exporting ? 'Generating…' : 'Export PPTX'}
					</Button>
				</div>
			) : (
				<p className="text-xs text-muted-foreground">Nothing selected yet.</p>
			)}
		</Panel>
	);
}
