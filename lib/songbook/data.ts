import songFile from './SDAH.json';
import { icoSongbookSchema, type icoHymn } from './types';

/**
 * The Songbook data seam. Every Hymn lookup flows through here, so the rest of
 * the app never reaches into the JSON shape directly.
 */
const songbook = icoSongbookSchema.parse(songFile);

export const hymns: icoHymn[] = songbook.hymns;
export const hymnByNumber = new Map<number, icoHymn>(hymns.map((hymn) => [hymn.number, hymn]));

export function getSongNum(number: number): icoHymn | undefined {
	return hymnByNumber.get(number);
}

export function getSongbookPrefix(): string {
	return songbook.prefix;
}
