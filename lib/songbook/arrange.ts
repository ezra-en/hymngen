import { type icoHymn, type icoRefrain, type icoVerse, type Slide } from './types';

/** Max estimated line width before a line is split in two. */
const WIDE_LINE = 40.1;

/**
 * How wide a line is, in the units the reflow rule understands. The default is
 * a character-class heuristic; a real measurer (DOM/canvas/pretext) can be
 * injected through `arrangeSlides` without changing the arrangement logic.
 */
export type MeasureLine = (line: string) => number;

function estimateLineWidth(line: string): number {
	const thin = line.match(/[fijlt,';]/g)?.length ?? 0;
	const mid = line.match(/[abcdeghknopqrsuvxyzIJL ]/g)?.length ?? 0;
	const wide = line.match(/[mwABCDEFGHKNOPQRSTUVXYZMW—]/g)?.length ?? 0;

	return thin * 0.5 + mid + wide * 1.8;
}

function adjustVerseWidth(verse: icoVerse, measureLine: MeasureLine): string[] {
	const adjustedLines: string[] = [];

	for (const line of verse.lines) {
		if (measureLine(line) <= WIDE_LINE) {
			adjustedLines.push(line);
			continue;
		}

		const words = line.trim().split(/(?=[—])|[ ]/g);
		const chars = line.trim().split('');

		const pIndexes: number[] = [];
		chars.slice(0, -1).forEach((char, index) => {
			if (/[,—;]/.test(char)) pIndexes.push(index);
		});

		const halfwayChars = chars.length / 2;
		const halfwayWords = words.length / 2;
		let splitIndex: number | undefined;

		for (const pIndex of pIndexes) {
			if (Math.abs(pIndex - halfwayChars) <= 8) {
				splitIndex = pIndex + 1;
			}
		}

		if (splitIndex === undefined) {
			splitIndex = words.slice(0, halfwayWords).join(' ').length;
		}

		const head = chars.slice(0, splitIndex);
		const tail = chars.slice(head.length);
		adjustedLines.push(head.join(''), tail.join(''));
	}

	return adjustedLines;
}

function parseVerse(verse: icoVerse, isLastSlide: boolean, measureLine: MeasureLine): Slide[] {
	const verseTitle = verse.type === 'Verse' ? `${verse.type} ${verse.verseNo}` : verse.type;

	const lines = adjustVerseWidth(verse, measureLine);
	const linesNum = lines.length;

	let optimalLineNum = 5;
	if (linesNum % 3 === 0) {
		optimalLineNum = 3;
	} else if (
		(linesNum % 2 === 0 && linesNum > optimalLineNum && linesNum % 5 !== 0) ||
		linesNum % 7 === 0
	) {
		optimalLineNum = 4;
	}

	const slides: Slide[] = [];

	if (linesNum <= optimalLineNum) {
		const endMarker = isLastSlide ? ' Ø' : '';
		const text = lines
			.map((line, index) => `${line}${index + 1 === linesNum ? endMarker : ''}`)
			.join('\n');
		slides.push({ text, name: verseTitle });
		return slides;
	}

	const vSlidesNum = Math.ceil(linesNum / optimalLineNum);
	for (let i = 0; i < vSlidesNum; i++) {
		const chop = lines.slice(i * optimalLineNum, (i + 1) * optimalLineNum);
		const isLastSlidePostReflow = i + 1 === vSlidesNum && isLastSlide;
		const text = chop
			.map(
				(line, index) => `${line}${isLastSlidePostReflow && index + 1 === chop.length ? ' Ø' : ''}`
			)
			.join('\n');
		slides.push({ text, name: verseTitle });
	}

	return slides;
}

/**
 * Arrange a Hymn's verses into presentable Slides: line-width reflow, verse
 * chunking, Refrain interleave after every verse, and the end-of-song marker.
 *
 * `measureLine` is the layout seam: pass a real text measurer to replace the
 * heuristic without touching the composition rules.
 */
export function arrangeSlides(
	song: icoHymn,
	measureLine: MeasureLine = estimateLineWidth
): Slide[] {
	if (song.order !== undefined) return arrangeByOrder(song, song.order, measureLine);

	let verses = song.verses;

	const refrain = verses.find((verse): verse is icoRefrain => verse.type === 'Refrain');
	const hasRefrain = refrain !== undefined;
	if (hasRefrain) {
		verses = verses.filter((verse) => verse.type !== 'Refrain');
	}

	const verseSlides: Slide[] = [];

	verses.forEach((verse, index) => {
		if (hasRefrain && refrain) {
			verseSlides.push(...parseVerse(verse, false, measureLine));
			const isFinalRefrain = index + 1 === verses.length;
			verseSlides.push(...parseVerse(refrain, isFinalRefrain, measureLine));
		} else {
			verseSlides.push(...parseVerse(verse, index + 1 === verses.length, measureLine));
		}
	});

	return verseSlides;
}

/**
 * Arrange a Hymn that declares its own order. Tokens are `R`/`C`/`Refrain`
 * for the refrain and `V2`/`2` for a verse number. Anything the Hymn does not
 * contain is a data error and fails loudly during tests.
 */
function arrangeByOrder(song: icoHymn, order: string, measureLine: MeasureLine): Slide[] {
	const versesByNumber = new Map<string, icoVerse>();
	let refrain: icoRefrain | undefined;

	for (const verse of song.verses) {
		if (verse.type === 'Refrain') refrain ??= verse;
		else versesByNumber.set(verse.verseNo, verse);
	}

	const tokens = order.trim().split(/\s+/).filter(Boolean);
	if (tokens.length === 0) throw new Error(`Hymn ${song.number}: empty stanza order`);

	const sequence = tokens.map((token) => {
		if (/^(r|c|refrain|chorus)$/i.test(token)) {
			if (!refrain) throw new Error(`Hymn ${song.number}: order uses a refrain, but none exists`);
			return refrain;
		}

		const number = token.replace(/^(v|verse)/i, '');
		const verse = versesByNumber.get(number);
		if (!verse) {
			throw new Error(
				`Hymn ${song.number}: order references verse ${number}, which does not exist`
			);
		}
		return verse;
	});

	return sequence.flatMap((verse, index) =>
		parseVerse(verse, index === sequence.length - 1, measureLine)
	);
}
