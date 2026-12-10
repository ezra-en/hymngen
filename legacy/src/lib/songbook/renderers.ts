// PptxGenJS arrives as a browser global from static/pptxgen.bundle.js (see app.html),
// so the pptx adapter stays untyped here by design. Tests cross the export
// interface with a file-less double instead of touching this global.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const PptxGenJS: any;

import { arrangeSlides } from './songArrangement';
import { getSongbookPrefix } from './parsers';
import { type icoHymn } from './types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function addSlideNumber(currentSlide: number, totalSlides: number, slide: any) {
	slide.addText(`${currentSlide}/${totalSlides}`, {
		x: '90%',
		y: '90%',
		fontFace: 'Montserrat ExtraBold',
		fontSize: 24,
		bold: true,
		w: 1.0,
		h: 0.5
	});
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function renderSlide(
	pptx: any,
	slideNumber: number,
	slideTotal: number,
	stanzaTitle: string = '',
	stanzaContent: string,
	songTitle: string,
	songbookPrefix?: string,
	songNum?: number
) {
	const slide = pptx.addSlide();

	slide.background = { color: 'F2F2F2' };

	// Title
	if (songbookPrefix) {
		slide.addText(`${songbookPrefix}${songNum}: ${songTitle}`, {
			fontFace: 'Montserrat ExtraBold',
			fontSize: 33,
			align: 'center',
			w: '100%',
			h: 1.0
		});
	} else {
		slide.addText(`${songTitle}`, {
			fontFace: 'Montserrat ExtraBold',
			fontSize: 33,
			align: 'center',
			w: '100%',
			h: 1.0
		});
	}

	slide.addText(`${stanzaTitle}`, {
		fontFace: 'Montserrat SemiBold',
		fontSize: 24,
		align: 'center',
		w: '100%',
		h: 1.0,
		y: 0.5
	});

	// Slide Numbers
	addSlideNumber(slideNumber, slideTotal, slide);

	// Content
	slide.addText(stanzaContent, {
		align: 'center',
		fontSize: 36,
		fontFace: 'Albert Sans',
		w: '100%',
		h: '75%',
		y: 1.2,
		lineSpacingMultiple: 1.5
	});
}

function nextSabbath(nowDate: Date) {
	const today = new Date(nowDate);
	const nextSabbath = new Date(today.setDate(today.getDate() + (6 - today.getDay())));
	return nextSabbath;
}

function dateFormat(nowDate: Date) {
	return nowDate.toLocaleDateString().split('/').reverse().join('-');
}

/**
 * Export one Hymn as a dated PPTX file. Slide construction is delegated to the
 * Slide arrangement module; the Songbook prefix comes from the data seam.
 */
export function exportSong(song: icoHymn) {
	const prefix = getSongbookPrefix();
	const slides = arrangeSlides(song);

	const pptx = new PptxGenJS();

	slides.forEach((slide, i) => {
		renderSlide(
			pptx,
			i + 1,
			slides.length,
			slide.name,
			slide.text,
			song.title,
			prefix,
			song.number
		);
	});

	pptx.writeFile({
		fileName: `${dateFormat(nextSabbath(new Date()))} ${prefix}${song.number
			?.toString()
			.padStart(3, '0')} ${song.title}`
	});
}
