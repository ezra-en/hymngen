import { describe, it, expect } from 'vitest';
import { hymns } from './parsers';
import { arrangeSlides } from './songArrangement';

// Golden pins: the arrangement module owns the Verse→Slide composition, so
// its exact output is frozen here. Any intentional change must update these.
describe('arrangeSlides', () => {
	it('arranges every Hymn in the Songbook without failing', () => {
		expect(hymns.length).toBeGreaterThan(600);
		for (const hymn of hymns) {
			const slides = arrangeSlides(hymn);
			expect(slides.length, `hymn ${hymn.number}`).toBeGreaterThan(0);
		}
	});

	it('interleaves the Refrain after every verse (hymn 100)', () => {
		const hymn = hymns.find((h) => h.number === 100)!;
		const slides = arrangeSlides(hymn);
		expect(slides.length).toBeGreaterThan(0);
		expect(slides[0].name).toBe('Verse 1');
		// Golden sequence: long lines reflow into 2 slides per stanza/refrain,
		// and the Refrain group follows every Verse group.
		expect(slides.map((s) => s.name)).toEqual([
			'Verse 1', 'Verse 1',
			'Refrain', 'Refrain',
			'Verse 2', 'Verse 2',
			'Refrain', 'Refrain',
			'Verse 3', 'Verse 3',
			'Refrain', 'Refrain'
		]);
		// Every Refrain slide carries the refrain text; verses and refrains alternate in groups.
		const refrainSlides = slides.filter((s) => s.name === 'Refrain');
		expect(refrainSlides.length).toBeGreaterThan(0);
		const refrainText = refrainSlides.map((s) => s.text).join('\n');
		expect(refrainText).toContain('Great is Thy faithfulness!');
		const verseGroups = slides.filter((s) => s.name?.startsWith('Verse')).length;
		expect(verseGroups).toBeGreaterThan(0);
	});

	it('places the end-of-song marker only on the final slide', () => {
		const hymn = hymns.find((h) => h.number === 100)!;
		const slides = arrangeSlides(hymn);
		expect(slides[slides.length - 1].text).toContain(' Ø');
		for (const slide of slides.slice(0, -1)) {
			expect(slide.text).not.toContain(' Ø');
		}
	});

	it('arranges a hymn without refrain as plain verse slides', () => {
		const hymn = hymns.find((h) => !h.verses.some((v) => v.type === 'Refrain'))!;
		const slides = arrangeSlides(hymn);
		expect(slides.length).toBeGreaterThan(0);
		expect(slides.every((s) => s.name?.startsWith('Verse'))).toBe(true);
		expect(slides[slides.length - 1].text).toContain(' Ø');
	});
});
