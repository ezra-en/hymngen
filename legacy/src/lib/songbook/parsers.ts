import { type icoHymn } from './types';
import songFile from './SDAH.json' assert { type: 'json' };

/** The Songbook data seam: every Hymn lookup flows through here. */
export const hymns: icoHymn[] = songFile.hymns;

export function getSongNum(number: number): icoHymn | undefined {
	return hymns.find((hymn) => hymn.number === number);
}

export function getSongTitle(title: string): icoHymn | undefined {
	return hymns.find((hymn) => hymn.title === title);
}

export function getSongbookPrefix(): string {
	return songFile.prefix;
}
