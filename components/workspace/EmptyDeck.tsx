import { Presentation } from 'lucide-react';

export function EmptyDeck() {
	return (
		<div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card px-6 text-center">
			<Presentation className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
			<p className="text-sm font-medium">No hymn selected</p>
			<p className="max-w-xs text-xs text-muted-foreground">
				Pick a hymn by number or search by title or lyric. The slide preview appears here.
			</p>
		</div>
	);
}
