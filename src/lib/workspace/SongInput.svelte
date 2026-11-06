<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { Label } from '$lib/components/ui/label';
	import { getSongNum } from '$lib/songbook/parsers';
	import { icoHymnSchema, type icoHymn } from '$lib/songbook/types';
	import { exportSong } from '$lib/songbook/renderers';
	import { toast } from 'svelte-sonner';
	import Search from '$lib/components/custom/Search.svelte';
	import SlideDeck from '$lib/workspace/SlideDeck.svelte';

	let song: number = 0;
	let valid: boolean = false;
	let songData: icoHymn | undefined = undefined;

	$: {
		const songCheck = icoHymnSchema.safeParse(getSongNum(song));
		if (songCheck.success) {
			valid = true;
			songData = songCheck.data;
		} else {
			valid = false;
			songData = undefined;
		}
	}

	function generate() {
		if (!songData) return;
		toast(`Generating AH${songData.number} PPTX`);
		exportSong(songData);
	}
</script>

<main class="flex flex-col gap-1.5">
	<Label for="song">Song Number</Label>
	<div class="flex flex-row gap-3">
		<Search bind:setSelectedSong={song} />
		<Button variant="outline" disabled={!valid || !songData} on:click={generate}>
			{#if !valid || !songData}
				Enter Song #
			{:else}
				Download {songData.title}.pptx
			{/if}
		</Button>
	</div>
	{#if valid && songData}
		{#key songData.number}
			<SlideDeck hymn={songData} />
		{/key}
	{/if}
</main>
