import {
	icoRefrainSchema,
	icoStanzaSchema,
	type icoHymn,
	type icoVerse
} from './types';
import type { Slide } from './types';

/** Max estimated line width before a line is split in two. */
const WIDE_LINE = 40.1;

function lineWidthEstimator(line: string): number {
	const thin = line.match(/[fijlt,';]/g)?.length ?? 0;
	const mid = line.match(/[abcdeghknopqrsuvxyzIJL ]/g)?.length ?? 0;
	const wide = line.match(/[mwABCDEFGHKNOPQRSTUVXYZMW—]/g)?.length ?? 0;

	return thin * 0.5 + mid + wide * 1.8;
}

function adjustVerseWidth(verse: icoVerse): string[] {
	const lines = verse.lines;

	const adjustedLines: string[] = [];

	for (const line of lines) {
		const lineW = lineWidthEstimator(line);

		if (lineW > WIDE_LINE) {
			const words = line.trim().split(/(?=[—])|[ ]/g);
			const chars = line.trim().split('');

			const pIndexes: number[] = [];
			chars.slice(0, -1).reduce((last, char, wordI) => {
				if (char.match(/[,—;]/g) !== null) {
					pIndexes.push(wordI);
					return char;
				}
				return last;
			}, '');

			const halfwayChars = chars.length / 2;
			const halfwayWords = words.length / 2;
			let nIndex: number | undefined;

			for (const pIndex of pIndexes) {
				if (Math.abs(pIndex - halfwayChars) <= 8) {
					nIndex = pIndex + 1;
				}
			}

			if (nIndex === undefined) {
				nIndex = words.slice(0, halfwayWords).join(' ').length;
			}

			const a = chars.slice(0, nIndex);
			const b = chars.slice(a.length);
			adjustedLines.push(a.join(''));
			adjustedLines.push(b.join(''));
		} else adjustedLines.push(line);
	}

	return adjustedLines;
}

function parseVerse(v: icoVerse, isLastSlide: boolean): Slide[] {
	const isStanza = icoStanzaSchema.safeParse(v);
	const verseTitle = isStanza.success ? `${v.type} ${isStanza.data.verseNo}` : v.type;

	const slides: Slide[] = [];

	const lines = adjustVerseWidth(v);
	const linesNum = lines.length;

	let verseText = '';
	let optimalLineNum = 5;

	if (linesNum % 3 === 0) {
		// 3, 6, 9
		optimalLineNum = 3;
	} else if (
		(linesNum % 2 === 0 && linesNum > optimalLineNum && linesNum % 5 !== 0) || // e.g. 6 (split by 3 first), 8
		linesNum % 7 === 0
	) {
		optimalLineNum = 4;
	}

	if (linesNum <= optimalLineNum) {
		// Optimal line length: one slide
		lines.forEach((line, lineI) => {
			verseText =
				`${verseText}${line}${
					isLastSlide && lineI + 1 === linesNum ? ' Ø' : '' // if EOV & EOH, place ' Ø' signaling EOS
				}${lineI + 1 !== linesNum ? '\n' : ''}`;
		});

		slides.push({ text: verseText, name: verseTitle });
	} else {
		const vSlidesNum = Math.ceil(linesNum / optimalLineNum);

		for (let i = 0; i < vSlidesNum; i++) {
			const isLastSlidePostReflow = i + 1 === vSlidesNum && isLastSlide;

			const begin = i * optimalLineNum;
			const end = (i + 1) * optimalLineNum;
			const chop = lines.slice(begin, end);
			chop.forEach((line, lineIndex) => {
				const isLastLinePostChop = lineIndex + 1 === chop.length;
				verseText =
					`${verseText}${line}${
						isLastSlidePostReflow && isLastLinePostChop ? ' Ø' : '' // if EOV & EOH, place ' Ø' signaling EOS
					}${lineIndex + 1 !== linesNum ? '\n' : ''}`;
			});

			slides.push({ text: verseText, name: verseTitle });
			verseText = '';
		}
	}
	return slides;
}

/**
 * Arrange a Hymn's verses into presentable Slides: line-width reflow, verse
 * chunking, Refrain interleave after every verse, and the end-of-song marker.
 */
export function arrangeSlides(song: icoHymn): Slide[] {
	let verses = song.verses;

	// Refrain support: a Refrain is the verse without a verse number.
	const refrain = verses.find((verse) => !!icoRefrainSchema.safeParse(verse).success);

	const hasRefrain = refrain !== undefined;
	if (hasRefrain) {
		verses = verses.filter((verse) => verse.type !== 'Refrain');
	}

	const verseSlides: Slide[] = [];

	verses.forEach((v, verseIndex) => {
		if (hasRefrain && refrain) {
			verseSlides.push(...parseVerse(v, false));
			verseSlides.push(...parseVerse(refrain, (verseIndex + 1) * 2 === verses.length * 2));
		} else verseSlides.push(...parseVerse(v, verseIndex + 1 === verses.length));
	});
	return verseSlides;
}
