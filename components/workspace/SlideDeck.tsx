'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Copy, Download, Maximize, Minimize } from 'lucide-react';
import { toast } from 'sonner';
import { arrangeSlides } from '@/lib/songbook/arrange';
import type { icoHymn } from '@/lib/songbook/types';
import { copySlideText, toggleFullscreen } from '@/lib/workspace/presentation';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function SlideDeck({
	hymn,
	exporting,
	onExport
}: {
	hymn: icoHymn;
	exporting: boolean;
	onExport: () => void;
}) {
	const slides = useMemo(() => arrangeSlides(hymn), [hymn]);
	const [index, setIndex] = useState(0);
	const [presenting, setPresenting] = useState(false);
	const deckRef = useRef<HTMLDivElement>(null);

	const slide = slides[Math.min(index, slides.length - 1)];
	const atStart = index === 0;
	const atEnd = index >= slides.length - 1;

	const goTo = (next: number) => setIndex(Math.min(Math.max(next, 0), slides.length - 1));

	useEffect(() => {
		function onFullscreenChange() {
			setPresenting(document.fullscreenElement === deckRef.current);
		}
		document.addEventListener('fullscreenchange', onFullscreenChange);
		return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
	}, []);

	useEffect(() => {
		function onKeyDown(event: KeyboardEvent) {
			const target = event.target as HTMLElement | null;
			if (
				target?.isContentEditable ||
				target?.tagName === 'INPUT' ||
				target?.tagName === 'TEXTAREA' ||
				target?.tagName === 'SELECT'
			) {
				return;
			}

			if (event.key === 'ArrowRight' || event.key === ' ') {
				event.preventDefault();
				setIndex((current) => Math.min(current + 1, slides.length - 1));
			} else if (event.key === 'ArrowLeft') {
				event.preventDefault();
				setIndex((current) => Math.max(current - 1, 0));
			} else if (event.key === 'Home') {
				event.preventDefault();
				setIndex(0);
			} else if (event.key === 'End') {
				event.preventDefault();
				setIndex(slides.length - 1);
			}
		}
		document.addEventListener('keydown', onKeyDown);
		return () => document.removeEventListener('keydown', onKeyDown);
	}, [slides.length]);

	async function present() {
		if (!deckRef.current) return;
		try {
			setPresenting(await toggleFullscreen(deckRef.current));
		} catch {
			toast.error('Fullscreen is not available in this browser.');
		}
	}

	async function copy() {
		if (!slide) return;
		try {
			await copySlideText(slide.text);
			toast.success('Verse text copied.');
		} catch {
			toast.error('Could not copy to the clipboard.');
		}
	}

	return (
		<div className="flex flex-col gap-3">
			<div className="flex flex-wrap items-center gap-2">
				<Button size="sm" onClick={present}>
					{presenting ? (
						<Minimize className="h-4 w-4" aria-hidden="true" />
					) : (
						<Maximize className="h-4 w-4" aria-hidden="true" />
					)}
					{presenting ? 'Exit' : 'Present'}
				</Button>

				<div className="flex items-center gap-1">
					<Button
						size="icon-sm"
						onClick={() => goTo(index - 1)}
						disabled={atStart}
						aria-label="Previous slide"
					>
						<ChevronLeft className="h-4 w-4" aria-hidden="true" />
					</Button>
					<span className="min-w-16 text-center text-sm tabular-nums text-muted-foreground">
						{index + 1} / {slides.length}
					</span>
					<Button
						size="icon-sm"
						onClick={() => goTo(index + 1)}
						disabled={atEnd}
						aria-label="Next slide"
					>
						<ChevronRight className="h-4 w-4" aria-hidden="true" />
					</Button>
				</div>

				<Button
					variant="primary"
					size="sm"
					onClick={onExport}
					disabled={exporting}
					className="ml-auto"
				>
					<Download className="h-4 w-4" aria-hidden="true" />
					{exporting ? 'Generating…' : 'Export PPTX'}
				</Button>
			</div>

			<div
				ref={deckRef}
				role="group"
				aria-roledescription="slide"
				aria-label={`Slide ${index + 1} of ${slides.length}`}
				className={cn(
					'@container relative flex aspect-video w-full flex-col overflow-hidden rounded-xl border border-slide-border bg-slide text-slide-foreground shadow-sm',
					'fullscreen:aspect-auto fullscreen:h-screen fullscreen:w-screen fullscreen:rounded-none fullscreen:border-0'
				)}
			>
				{slide && (
					<>
						<div className="flex items-start justify-between gap-3 px-[5cqw] pt-[4cqw]">
							<p className="text-[clamp(0.65rem,1.9cqw,1.1rem)] font-semibold uppercase tracking-[0.16em] text-slide-muted">
								<span className="tabular-nums">{hymn.number}</span>
								<span className="mx-2 opacity-50">·</span>
								{slide.name}
							</p>
							{!presenting && (
								<button
									type="button"
									onClick={copy}
									aria-label="Copy slide text"
									title="Copy slide text"
									className="rounded-md border border-slide-border p-1.5 text-slide-muted transition-colors hover:text-slide-foreground"
								>
									<Copy className="h-4 w-4" aria-hidden="true" />
								</button>
							)}
						</div>

						<div className="flex min-h-0 flex-1 items-center justify-center px-[6cqw] pb-[6cqw] pt-[2cqw]">
							<pre className="w-full whitespace-pre-wrap text-center font-slide text-[clamp(1rem,4.4cqw,3.5rem)] leading-[1.45]">
								{slide.text}
							</pre>
						</div>

						<span
							className="absolute bottom-[3cqw] right-[4cqw] text-[clamp(0.6rem,1.7cqw,1rem)] tabular-nums text-slide-muted"
							aria-live="polite"
						>
							{index + 1}/{slides.length}
						</span>
					</>
				)}
			</div>
		</div>
	);
}
