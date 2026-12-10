<script lang="ts">
	import Check from 'svelte-radix/Check.svelte';
	import CaretSort from 'svelte-radix/CaretSort.svelte';
	import { tick, onMount } from 'svelte';
	import * as Command from '$lib/components/ui/command/index.js';
	import * as Popover from '$lib/components/ui/popover/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { cn } from '$lib/utils.js';
	import { hymns } from '$lib/songbook/parsers';
	import type { icoHymn } from '$lib/songbook/types';
	import { searchHymns, type GroupedHymnResults } from '$lib/search/hymnSearch';
	import { listRecent, recordRecent } from '$lib/cache/hymnCache';

	let open = false;
	export let setSelectedSong = 0;
	let recentHymns: icoHymn[] = [];
	let searchString = '';

	// Pure derivation: the selected Hymn's label. Writes happen at the
	// selection seam (selectHymn) only — never from a derivation.
	$: selectedHymn = hymns.find((hymn) => hymn.number === setSelectedSong);
	$: selectedValue = selectedHymn ? `${selectedHymn.number}: ${selectedHymn.title}` : 'Find a song...';

	// Hymn search module owns the index, ranking, and grouping.
	let grouped: GroupedHymnResults = { byNumber: [], byTitle: [], byContent: [] };
	$: grouped = searchHymns(searchString);

	// Load recent hymns on mount
	onMount(async () => {
		recentHymns = await listRecent();
	});

	// We want to refocus the trigger button when the user selects
	// an item from the list so users can continue navigating the
	// rest of the form with the keyboard.
	function closeAndFocusTrigger(triggerId: string) {
		open = false;
		tick().then(() => {
			document.getElementById(triggerId)?.focus();
		});
	}

	async function selectHymn(hymn: icoHymn, triggerId: string) {
		setSelectedSong = hymn.number;
		await recordRecent(hymn);
		recentHymns = await listRecent();
		closeAndFocusTrigger(triggerId);
	}
</script>

<Popover.Root bind:open let:ids>
	<Popover.Trigger asChild let:builder>
		<Button
			builders={[builder]}
			variant="outline"
			role="combobox"
			aria-expanded={open}
			class="w-auto justify-between"
		>
			{selectedValue}
			<CaretSort class="ml-2 h-4 w-4 shrink-0 opacity-50" />
		</Button>
	</Popover.Trigger>
	<Popover.Content class="min-w-[200px] p-0" side="bottom" avoidCollisions={false} align="start">
		<Command.Root shouldFilter={false}>
			<Command.Input placeholder="Search songs..." class="h-9" bind:value={searchString} />
			<Command.Empty>No song found.</Command.Empty>
			<Command.List>
				{#if searchString === '' && recentHymns.length > 0}
					<Command.Group heading="Recent">
						{#each recentHymns as hymn}
							<Command.Item
								value={`${hymn.number}: ${hymn.title}`}
								onSelect={() => {
									selectHymn(hymn, ids.trigger);
								}}
							>
								<div class="flex flex-col">
									<div>{hymn.number}: {hymn.title}</div>
								</div>
							</Command.Item>
						{/each}
					</Command.Group>
				{:else if grouped.byNumber.length === 0 && grouped.byTitle.length === 0 && grouped.byContent.length === 0 && searchString !== ''}
					<Command.Empty>No song found.</Command.Empty>
				{:else}
					{#if grouped.byNumber?.length > 0}
						<Command.Group heading="By Number">
							{#each grouped.byNumber as hymn}
								<Command.Item
									value={`${hymn.number}: ${hymn.title}`}
									onSelect={() => {
										selectHymn(hymn, ids.trigger);
									}}
								>
									<div class="flex flex-col">
										<div>{hymn.number}: {hymn.title}</div>
									</div>
								</Command.Item>
							{/each}
						</Command.Group>
					{/if}

					{#if grouped.byTitle?.length > 0}
						<Command.Group heading="By Title">
							{#each grouped.byTitle as hymn}
								<Command.Item
									value={`${hymn.number}: ${hymn.title}`}
									onSelect={() => {
										selectHymn(hymn, ids.trigger);
									}}
								>
									<Check
										class={cn(
											'mr-2 h-4 w-4',
											setSelectedSong !== hymn.number && 'text-transparent'
										)}
									/>
									<div class="flex flex-col">
										<div>{hymn.number}: {hymn.title}</div>
									</div>
								</Command.Item>
							{/each}
						</Command.Group>
					{/if}

					{#if grouped.byContent?.length > 0}
						<Command.Group heading="In Lyrics">
							{#each grouped.byContent as hymn}
								<Command.Item
									value={`${hymn.number}: ${hymn.title}`}
									onSelect={() => {
										selectHymn(hymn, ids.trigger);
									}}
								>
									<Check
										class={cn(
											'mr-2 h-4 w-4',
											setSelectedSong !== hymn.number && 'text-transparent'
										)}
									/>
									<div class="flex flex-col">
										<div>{hymn.number}: {hymn.title}</div>
										{#if hymn.verses?.[0]?.lines?.[0]}
											<div class="truncate text-sm text-muted-foreground">
												{hymn.verses[0].lines[0]}
											</div>
										{/if}
									</div>
								</Command.Item>
							{/each}
						</Command.Group>
					{/if}
				{/if}
			</Command.List>
		</Command.Root>
	</Popover.Content>
</Popover.Root>
