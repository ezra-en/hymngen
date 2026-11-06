import songFile from './SDAH.json';
import type { icoHymn } from './types';

/**
 * The Songbook data seam. Every Hymn lookup flows through here, so the rest of
 * the app never reaches into the JSON shape directly.
 */
export const hymns = songFile.hymns as icoHymn[];

export function getSongNum(number: number): icoHymn | undefined {
	return hymns.find((hymn) => hymn.number === number);
}

export function getSongTitle(title: string): icoHymn | undefined {
	return hymns.find((hymn) => hymn.title === title);
}

export function getSongbookPrefix(): string {
	return songFile.prefix;
}
