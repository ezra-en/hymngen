import { describe, expect, it } from 'vitest';
import { arrangeSlides } from '@/lib/songbook/arrange';
import { hymns } from '@/lib/songbook/data';

// Golden pins: the arrangement module owns the Verse→Slide composition, so
// its exact output is frozen here. Any intentional change must update these.
describe('arrangeSlides', () => {
	it('arranges every Hymn in the Songbook without failing', () => {
		expect(hymns.length).toBeGreaterThan(600);
		for (const hymn of hymns) {
			expect(arrangeSlides(hymn).length, `hymn ${hymn.number}`).toBeGreaterThan(0);
		}
	});

	it('interleaves the Refrain after every verse (hymn 100)', () => {
		const hymn = hymns.find((candidate) => candidate.number === 100)!;
		const slides = arrangeSlides(hymn);

		expect(slides[0].name).toBe('Verse 1');
		expect(slides.map((slide) => slide.name)).toEqual([
			'Verse 1',
			'Verse 1',
			'Refrain',
			'Refrain',
			'Verse 2',
			'Verse 2',
			'Refrain',
			'Refrain',
			'Verse 3',
			'Verse 3',
			'Refrain',
			'Refrain'
		]);

		const refrainText = slides
			.filter((slide) => slide.name === 'Refrain')
			.map((slide) => slide.text)
			.join('\n');
		expect(refrainText).toContain('Great is Thy faithfulness!');
	});

	it('places the end-of-song marker only on the final slide', () => {
		const hymn = hymns.find((candidate) => candidate.number === 100)!;
		const slides = arrangeSlides(hymn);

		expect(slides[slides.length - 1].text).toContain(' Ø');
		for (const slide of slides.slice(0, -1)) {
			expect(slide.text).not.toContain(' Ø');
		}
	});

	it('arranges a hymn without refrain as plain verse slides', () => {
		const hymn = hymns.find((candidate) => !candidate.verses.some((v) => v.type === 'Refrain'))!;
		const slides = arrangeSlides(hymn);

		expect(slides.length).toBeGreaterThan(0);
		expect(slides.every((slide) => slide.name?.startsWith('Verse'))).toBe(true);
		expect(slides[slides.length - 1].text).toContain(' Ø');
	});

	it('lets a real measurer replace the heuristic through the seam', () => {
		const hymn = hymns.find((candidate) => candidate.number === 100)!;
		const heuristic = arrangeSlides(hymn).length;
		const alwaysWide = arrangeSlides(hymn, () => Number.POSITIVE_INFINITY).length;

		expect(alwaysWide).toBeGreaterThan(heuristic);
	});

	it('honors a declared stanza order (hymn 93 opens with the refrain)', () => {
		const hymn = hymns.find((candidate) => candidate.number === 93)!;
		const slides = arrangeSlides(hymn);

		expect(slides.map((slide) => slide.name)).toEqual([
			'Refrain',
			'Verse 2',
			'Refrain',
			'Verse 3',
			'Refrain',
			'Verse 4',
			'Refrain',
			'Verse 5',
			'Refrain'
		]);
		expect(slides[slides.length - 1].text).toContain(' Ø');
	});

	it('accepts every declared order in the Songbook', () => {
		const ordered = hymns.filter((hymn) => hymn.order !== undefined);

		expect(ordered.length).toBeGreaterThan(0);
		for (const hymn of ordered) {
			expect(() => arrangeSlides(hymn), `hymn ${hymn.number}`).not.toThrow();
		}
	});

	it('applies an explicit order to any hymn', () => {
		const hymn = hymns.find((candidate) => candidate.number === 93)!;
		const slides = arrangeSlides({ ...hymn, order: 'V3 R V2' });

		expect(slides.map((slide) => slide.name)).toEqual(['Verse 3', 'Refrain', 'Verse 2']);
		expect(slides[slides.length - 1].text).toContain(' Ø');
		expect(slides[0].text).not.toContain(' Ø');
	});

	it('fails loudly when an order references a missing verse', () => {
		const hymn = hymns.find((candidate) => candidate.number === 93)!;

		expect(() => arrangeSlides({ ...hymn, order: 'V9' })).toThrow(/verse 9/);
		expect(() => arrangeSlides({ ...hymn, order: '   ' })).toThrow(/empty stanza order/);
	});

	it('fails loudly when an order uses a missing refrain', () => {
		const hymn = hymns.find(
			(candidate) => !candidate.verses.some((verse) => verse.type === 'Refrain')
		)!;

		expect(() => arrangeSlides({ ...hymn, order: 'R V1' })).toThrow(/refrain/);
	});
});
