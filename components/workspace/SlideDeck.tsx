'use client';

import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
	type FormEvent,
	type ReactNode
} from 'react';
import { ChevronLeft, ChevronRight, Copy, Download, Maximize, Minimize } from 'lucide-react';
import { toast } from 'sonner';
import { arrangeSlides } from '@/lib/songbook/arrange';
import { getSongNum } from '@/lib/songbook/data';
import type { icoHymn, Slide } from '@/lib/songbook/types';
import { copySlideText, toggleFullscreen } from '@/lib/workspace/presentation';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface NavState {
	hymn: number;
	index: number;
}

function clampIndex(index: number, length: number): number {
	return Math.min(Math.max(index, 0), Math.max(length - 1, 0));
}

function isTypingTarget(target: HTMLElement | null): boolean {
	return Boolean(
		target &&
		(target.isContentEditable ||
			target.tagName === 'INPUT' ||
			target.tagName === 'TEXTAREA' ||
			target.tagName === 'SELECT')
	);
}

export function SlideDeck({
	hymn,
	exporting,
	onExport,
	onSelectHymn
}: {
	hymn: icoHymn;
	exporting: boolean;
	onExport: () => void;
	onSelectHymn: (hymn: icoHymn) => void;
}) {
	const slides = useMemo(() => arrangeSlides(hymn), [hymn]);
	const [nav, setNav] = useState<NavState>({ hymn: hymn.number, index: 0 });
	const [presenting, setPresenting] = useState(false);
	const deckRef = useRef<HTMLDivElement>(null);

	// A new Hymn is a new deck, but the fullscreen element must stay mounted or
	// the browser drops fullscreen. Derive index 0 instead of remounting.
	const index = nav.hymn === hymn.number ? clampIndex(nav.index, slides.length) : 0;
	const slide = slides[Math.min(index, slides.length - 1)];
	const atStart = index === 0;
	const atEnd = index >= slides.length - 1;

	const goTo = useCallback(
		(next: number) => {
			setNav({ hymn: hymn.number, index: clampIndex(next, slides.length) });
		},
		[hymn.number, slides.length]
	);

	const step = useCallback(
		(delta: number) => {
			setNav((current) => {
				const base = current.hymn === hymn.number ? current.index : 0;
				return {
					hymn: hymn.number,
					index: clampIndex(base + delta, slides.length)
				};
			});
		},
		[hymn.number, slides.length]
	);

	const present = useCallback(async () => {
		if (!deckRef.current) return;
		try {
			setPresenting(await toggleFullscreen(deckRef.current));
		} catch {
			toast.error('Fullscreen is not available in this browser.');
		}
	}, []);

	useEffect(() => {
		function onFullscreenChange() {
			setPresenting(document.fullscreenElement === deckRef.current);
		}
		document.addEventListener('fullscreenchange', onFullscreenChange);
		return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
	}, []);

	useEffect(() => {
		function onKeyDown(event: KeyboardEvent) {
			if (isTypingTarget(event.target as HTMLElement | null)) return;
			if (event.metaKey || event.ctrlKey || event.altKey) return;

			if (event.key === 'ArrowRight' || event.key === ' ') {
				event.preventDefault();
				step(1);
			} else if (event.key === 'ArrowLeft') {
				event.preventDefault();
				step(-1);
			} else if (event.key === 'Home') {
				event.preventDefault();
				goTo(0);
			} else if (event.key === 'End') {
				event.preventDefault();
				goTo(slides.length - 1);
			} else if (event.key === 'f' || event.key === 'F') {
				event.preventDefault();
				void present();
			}
		}
		document.addEventListener('keydown', onKeyDown);
		return () => document.removeEventListener('keydown', onKeyDown);
	}, [goTo, step, present, slides.length]);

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
						onClick={() => step(-1)}
						disabled={atStart}
						aria-label="Previous slide"
					>
						<ChevronLeft className="h-4 w-4" aria-hidden="true" />
					</Button>
					<span className="min-w-16 text-center text-sm tabular-nums text-muted-foreground">
						{index + 1} / {slides.length}
					</span>
					<Button size="icon-sm" onClick={() => step(1)} disabled={atEnd} aria-label="Next slide">
						<ChevronRight className="h-4 w-4" aria-hidden="true" />
					</Button>
				</div>

				<div className="ml-auto flex items-center gap-2">
					<HymnJump onSelect={onSelectHymn} />
					<Button variant="primary" size="sm" onClick={onExport} disabled={exporting}>
						<Download className="h-4 w-4" aria-hidden="true" />
						{exporting ? 'Generating…' : 'Export PPTX'}
					</Button>
				</div>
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
							<p className="font-slide-heading text-[clamp(0.65rem,1.9cqw,1.1rem)] font-semibold uppercase tracking-[0.16em] text-slide-muted">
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

						{!presenting && (
							<span
								className="absolute bottom-[3cqw] right-[4cqw] font-slide-heading text-[clamp(0.6rem,1.7cqw,1rem)] tabular-nums text-slide-muted"
								aria-live="polite"
							>
								{index + 1}/{slides.length}
							</span>
						)}
					</>
				)}

				{presenting && (
					<div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-4">
						<div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 rounded-full border border-slide-border bg-white/90 px-2 py-1 text-slide-foreground shadow-lg backdrop-blur">
							<span className="hidden max-w-56 truncate px-2 text-[11px] font-semibold uppercase tracking-wider text-slide-muted sm:block">
								{hymn.number} · {hymn.title}
							</span>
							<SlideControl label="Previous slide" onClick={() => step(-1)} disabled={atStart}>
								<ChevronLeft className="h-4 w-4" aria-hidden="true" />
							</SlideControl>
							<span className="min-w-12 text-center text-xs tabular-nums">
								{index + 1}/{slides.length}
							</span>
							<SlideControl label="Next slide" onClick={() => step(1)} disabled={atEnd}>
								<ChevronRight className="h-4 w-4" aria-hidden="true" />
							</SlideControl>
							<span className="mx-1 h-5 w-px bg-slide-border" aria-hidden="true" />
							<HymnJump onSelect={onSelectHymn} tone="slide" />
							<SlideControl label="Exit fullscreen" onClick={() => void present()}>
								<Minimize className="h-4 w-4" aria-hidden="true" />
							</SlideControl>
						</div>
					</div>
				)}
			</div>

			<SlideOutline slides={slides} index={index} onSelect={goTo} />
		</div>
	);
}

function SlideControl({
	label,
	onClick,
	disabled,
	children
}: {
	label: string;
	onClick: () => void;
	disabled?: boolean;
	children: ReactNode;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			disabled={disabled}
			aria-label={label}
			title={label}
			className="rounded-full p-1.5 transition-colors hover:bg-black/5 disabled:opacity-30"
		>
			{children}
		</button>
	);
}

function HymnJump({
	onSelect,
	tone = 'app'
}: {
	onSelect: (hymn: icoHymn) => void;
	tone?: 'app' | 'slide';
}) {
	const [value, setValue] = useState('');
	const slide = tone === 'slide';

	function submit(event: FormEvent) {
		event.preventDefault();
		event.stopPropagation();

		const number = Number.parseInt(value, 10);
		const found = Number.isFinite(number) ? getSongNum(number) : undefined;
		if (!found) {
			toast.error(`Hymn ${value || '?'} is not in the SDA Hymnal.`);
			return;
		}

		onSelect(found);
		setValue('');
	}

	return (
		<form onSubmit={submit} className="flex items-center gap-1">
			<input
				value={value}
				onChange={(event) => setValue(event.target.value.replace(/\D/g, ''))}
				inputMode="numeric"
				autoComplete="off"
				aria-label="Jump to hymn number"
				placeholder={slide ? '#' : 'Hymn #'}
				className={cn(
					'h-8 rounded-md border px-2 text-base tabular-nums sm:text-xs',
					slide
						? 'w-14 border-slide-border bg-white/70 text-slide-foreground placeholder:text-slide-muted'
						: 'w-20 border-input bg-card text-foreground placeholder:text-muted-foreground'
				)}
			/>
			<Button
				type="submit"
				size="sm"
				variant={slide ? 'ghost' : 'secondary'}
				disabled={value === ''}
				className={slide ? 'h-8 px-2 text-slide-foreground hover:bg-black/5' : undefined}
			>
				Go
			</Button>
		</form>
	);
}

function SlideOutline({
	slides,
	index,
	onSelect
}: {
	slides: Slide[];
	index: number;
	onSelect: (index: number) => void;
}) {
	return (
		<nav aria-label="Slide outline" className="rounded-xl border border-border bg-card p-3">
			<div className="mb-2 flex items-baseline justify-between">
				<h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
					Structure
				</h2>
				<span className="text-[11px] text-muted-foreground tabular-nums">
					{slides.length} slides
				</span>
			</div>
			<ol className="flex flex-wrap gap-1.5">
				{slides.map((slide, slideIndex) => {
					const active = slideIndex === index;
					const endsSong = slide.text.trimEnd().endsWith('Ø');

					return (
						<li key={slideIndex}>
							<button
								type="button"
								onClick={() => onSelect(slideIndex)}
								aria-current={active ? 'step' : undefined}
								title={`Slide ${slideIndex + 1}: ${slide.name}`}
								className={cn(
									'flex items-baseline gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors',
									active
										? 'border-primary bg-accent text-accent-foreground'
										: 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
								)}
							>
								<span className="tabular-nums">{slideIndex + 1}</span>
								<span>{slide.name}</span>
								{endsSong && (
									<span className="opacity-60" aria-label="end of song">
										Ø
									</span>
								)}
							</button>
						</li>
					);
				})}
			</ol>
		</nav>
	);
}
