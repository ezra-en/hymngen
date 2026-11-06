'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import { arrangeSlides } from '@/lib/songbook/arrange';
import type { icoHymn } from '@/lib/songbook/types';
import { copySlideText, toggleFullscreen } from '@/lib/workspace/presentation';

export function SlideDeck({ hymn }: { hymn: icoHymn }) {
	const slides = useMemo(() => arrangeSlides(hymn), [hymn]);
	const [index, setIndex] = useState(0);
	const [presenting, setPresenting] = useState(false);
	const deckRef = useRef<HTMLDivElement>(null);

	const slide = slides[Math.min(index, slides.length - 1)];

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
			}
		}
		document.addEventListener('keydown', onKeyDown);
		return () => document.removeEventListener('keydown', onKeyDown);
	}, [slides.length]);

	async function present() {
		if (!deckRef.current) return;
		setPresenting(await toggleFullscreen(deckRef.current));
	}

	async function copy() {
		if (!slide) return;
		await copySlideText(slide.text);
		toast('Copied verse text to clipboard!');
	}

	return (
		<div className="flex flex-col gap-2">
			<div className="flex flex-row items-center gap-3">
				<button
					type="button"
					onClick={present}
					className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm"
				>
					{presenting ? 'Exit Fullscreen' : 'Present'}
				</button>
				<button
					type="button"
					onClick={() => setIndex((current) => Math.max(current - 1, 0))}
					disabled={index === 0}
					className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm disabled:opacity-50"
				>
					Prev
				</button>
				<button
					type="button"
					onClick={() => setIndex((current) => Math.min(current + 1, slides.length - 1))}
					disabled={index >= slides.length - 1}
					className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm disabled:opacity-50"
				>
					Next
				</button>
				<span className="ml-auto text-sm text-neutral-500">
					{index + 1} / {slides.length}
				</span>
			</div>

			<div
				ref={deckRef}
				className="relative aspect-video w-full overflow-hidden rounded-md border border-neutral-200 bg-white p-6"
			>
				{slide && (
					<>
						{!presenting && (
							<button
								type="button"
								onClick={copy}
								aria-label="Copy verse text"
								className="absolute right-2 top-2 rounded-md border border-neutral-200 p-1 text-neutral-400"
							>
								<Copy className="h-4 w-4" />
							</button>
						)}
						<div className="mb-4 text-center">
							<h2 className="text-xl font-normal">{slide.name}</h2>
						</div>
						<div className="flex h-[75%] items-center justify-center">
							<pre className="w-full whitespace-pre-wrap text-center font-sans text-3xl">
								{slide.text}
							</pre>
						</div>
					</>
				)}
			</div>
		</div>
	);
}
