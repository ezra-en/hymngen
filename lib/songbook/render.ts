import { arrangeSlides } from './arrange';
import { getSongbookPrefix } from './data';
import type { icoHymn } from './types';

/**
 * The slice of PptxGenJS this adapter uses. Keeping it structural makes the
 * export seam testable with a file-less double.
 */
export interface PptxSlideLike {
	background: { color: string };
	addText(text: string, options?: Record<string, unknown>): void;
}

export interface PptxLike {
	addSlide(): PptxSlideLike;
	writeFile(options: { fileName: string }): unknown;
}

export interface ExportOptions {
	/** Inject a double in tests; defaults to a real PptxGenJS instance. */
	pptx?: PptxLike;
	/** Inject "today"; defaults to the current date. */
	now?: Date;
}

function addSlideNumber(currentSlide: number, totalSlides: number, slide: PptxSlideLike) {
	slide.addText(`${currentSlide}/${totalSlides}`, {
		x: 0,
		y: '91%',
		w: '100%',
		h: 0.35,
		align: 'right',
		margin: 0,
		fontFace: 'Montserrat SemiBold',
		fontSize: 14,
		color: '595959'
	});
}

function renderSlide(
	pptx: PptxLike,
	slideNumber: number,
	slideTotal: number,
	stanzaTitle: string,
	stanzaContent: string,
	songTitle: string,
	songbookPrefix?: string,
	songNum?: number
) {
	const slide = pptx.addSlide();
	slide.background = { color: 'F2F2F2' };

	const title = songbookPrefix ? `${songbookPrefix}${songNum}: ${songTitle}` : songTitle;
	slide.addText(title, {
		fontFace: 'Montserrat ExtraBold',
		fontSize: 33,
		align: 'center',
		w: '100%',
		h: 1.0
	});

	slide.addText(stanzaTitle, {
		fontFace: 'Montserrat SemiBold',
		fontSize: 24,
		align: 'center',
		w: '100%',
		h: 1.0,
		y: 0.5
	});

	addSlideNumber(slideNumber, slideTotal, slide);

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

/** The Saturday that follows `now`, used in the exported file name. */
export function nextSabbath(now: Date): Date {
	const today = new Date(now);
	return new Date(today.setDate(today.getDate() + (6 - today.getDay())));
}

/** Deterministic local `YYYY-MM-DD`, independent of the host locale. */
export function formatDate(date: Date): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
}

export function exportFileName(song: icoHymn, prefix: string, now: Date): string {
	const number = song.number?.toString().padStart(3, '0') ?? '';
	return `${formatDate(nextSabbath(now))} ${prefix}${number} ${song.title}`;
}

/**
 * PptxGenJS ships CJS (via jszip), which the RSC server runner cannot evaluate.
 * Load it only when an export actually starts, in the browser.
 */
async function createPptx(): Promise<PptxLike> {
	const { default: PptxGenJS } = await import('pptxgenjs');
	return new PptxGenJS() as unknown as PptxLike;
}

/**
 * Export one Hymn as a dated PPTX file. Slide construction is delegated to the
 * arrangement module; the Songbook prefix comes from the data seam.
 */
export async function exportSong(song: icoHymn, options: ExportOptions = {}): Promise<PptxLike> {
	const pptx = options.pptx ?? (await createPptx());
	const now = options.now ?? new Date();
	const prefix = getSongbookPrefix();
	const slides = arrangeSlides(song);

	slides.forEach((slide, index) => {
		renderSlide(
			pptx,
			index + 1,
			slides.length,
			slide.name ?? '',
			slide.text,
			song.title,
			prefix,
			song.number
		);
	});

	// PptxGenJS resolves this once the browser download starts; awaiting it
	// keeps the caller's loading state honest.
	await pptx.writeFile({ fileName: exportFileName(song, prefix, now) });
	return pptx;
}
