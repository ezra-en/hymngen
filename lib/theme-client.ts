'use client';

import { parseTheme, THEME_STORAGE_KEY, type Theme } from './theme';

/**
 * The theme preference as an external store, so the provider can read it with
 * `useSyncExternalStore` instead of adopting it in an effect (which would
 * cascade a render after every mount).
 */

type Listener = () => void;

const listeners = new Set<Listener>();
let mediaQuery: MediaQueryList | null = null;
let mediaBound = false;
let storageBound = false;

function notify(): void {
	for (const listener of listeners) listener();
}

function getMediaQuery(): MediaQueryList | null {
	if (typeof window === 'undefined') return null;
	mediaQuery ??= window.matchMedia('(prefers-color-scheme: dark)');
	return mediaQuery;
}

function ensureMediaListener(): void {
	const media = getMediaQuery();
	if (!media || mediaBound) return;
	media.addEventListener('change', notify);
	mediaBound = true;
}

function onStorage(event: StorageEvent): void {
	if (event.key === THEME_STORAGE_KEY) notify();
}

function ensureStorageListener(): void {
	if (storageBound) return;
	window.addEventListener('storage', onStorage);
	storageBound = true;
}

export function subscribeTheme(listener: Listener): () => void {
	listeners.add(listener);
	ensureMediaListener();
	ensureStorageListener();

	return () => {
		listeners.delete(listener);
	};
}

export function getThemeSnapshot(): Theme {
	try {
		return parseTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
	} catch {
		return 'system';
	}
}

export function getServerThemeSnapshot(): Theme {
	return 'system';
}

export function getPrefersDarkSnapshot(): boolean {
	return getMediaQuery()?.matches ?? false;
}

export function getServerPrefersDarkSnapshot(): boolean {
	return false;
}

export function writeTheme(theme: Theme): void {
	try {
		window.localStorage.setItem(THEME_STORAGE_KEY, theme);
	} catch {
		// Private mode: the preference simply does not persist.
	}
	notify();
}
