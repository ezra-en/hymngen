<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { arrangeSlides } from '$lib/songbook/songArrangement';
	import type { icoHymn } from '$lib/songbook/types';
	import * as Carousel from '$lib/components/ui/carousel/index.js';
	import type { CarouselAPI } from '$lib/components/ui/carousel/context';
	import { AspectRatio } from '$lib/components/ui/aspect-ratio';
	import { copySlideText, toggleFullscreen } from '$lib/workspace/presentation';
	import { toast } from 'svelte-sonner';

	import Fade from 'embla-carousel-fade';
	import { Copy } from 'lucide-svelte';
	import { onMount } from 'svelte';

	export let hymn: icoHymn;

	// The Slide deck: slides computed once per Hymn, navigation state internal.
	$: slides = arrangeSlides(hymn);
	$: totalSlides = slides.length;

	let api: CarouselAPI;
	let current = 1;

	// Set up carousel API listeners when api becomes available
	$: if (api) {
		current = api.selectedScrollSnap() + 1;
		api.on('select', () => {
			current = api.selectedScrollSnap() + 1;
		});
	}

	function handleKeydown(e: KeyboardEvent) {
		if (!api) return;
		if (e.key === 'ArrowRight' || e.key === ' ') {
			api.scrollNext();
		} else if (e.key === 'ArrowLeft') {
			api.scrollPrev();
		}
	}

	let presenting = false;
	let deckElement: HTMLElement;

	function syncPresenting() {
		presenting = document.fullscreenElement === deckElement;
	}

	async function present() {
		if (deckElement) {
			presenting = await toggleFullscreen(deckElement);
		}
	}

	async function copy(text: string) {
		await copySlideText(text);
		toast('Copied verse text to clipboard!');
	}

	onMount(() => {
		document.addEventListener('keydown', handleKeydown);
		document.addEventListener('fullscreenchange', syncPresenting);
		return () => {
			document.removeEventListener('keydown', handleKeydown);
			document.removeEventListener('fullscreenchange', syncPresenting);
		};
	});
</script>

<div class="flex flex-col gap-1.5">
	<div class="flex flex-row gap-3">
		<Button variant="outline" on:click={present}>
			{#if presenting}
				Exit Fullscreen
			{:else}
				Present
			{/if}
		</Button>
	</div>
	<div bind:this={deckElement} class="h-full w-full">
		<Carousel.Root
			class="mx-auto aspect-video h-full w-full transition-all duration-300"
			bind:api
			opts={{
				align: 'center',
				watchDrag: false,
				containScroll: false
			}}
			plugins={[Fade()]}
		>
			<Carousel.Content class={`group ml-0 h-full w-full`}>
				{#each slides as slide}
					<Carousel.Item
						class="h-full w-full rounded-sm border border-gray-200 bg-white p-4"
						style="font-family: Albert Sans"
						id={slide.name}
					>
						<AspectRatio ratio={16 / 9}>
							<div class="presentation-content relative h-full">
								{#if !presenting}
									<Button
										class="absolute right-2 top-2 z-10 h-7 w-7 px-1 text-slate-400"
										size="sm"
										variant="outline"
										on:click={() => copy(slide.text)}
										aria-label="Copy verse text"
									>
										<Copy />
									</Button>
									<div
										class="absolute left-2 top-2 z-10 rounded-md bg-black/50 px-2 py-1 text-sm text-white"
									>
										{current} / {totalSlides}
									</div>
								{/if}
								<div class="mb-4 text-center">
									<h2 class="text-xl font-normal">{slide.name}</h2>
								</div>
								<div class="flex flex-1 items-center justify-center">
									<pre
										style="font-family: Albert Sans"
										class="w-full whitespace-pre-wrap text-center text-3xl">{slide.text}</pre>
								</div>
							</div>
						</AspectRatio>
					</Carousel.Item>
				{/each}
			</Carousel.Content>
			<Carousel.Previous />
			<Carousel.Next />
		</Carousel.Root>
	</div>
</div>
