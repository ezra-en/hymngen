import { describe, expect, it } from 'vitest';
import {
	exportFileName,
	exportSong,
	formatDate,
	nextSabbath,
	type PptxLike,
	type PptxSlideLike
} from '@/lib/songbook/render';
import { hymns } from '@/lib/songbook/data';

function fakePptx() {
	const written: string[] = [];
	const texts: string[] = [];

	const pptx: PptxLike = {
		addSlide(): PptxSlideLike {
			return {
				background: { color: '' },
				addText(text: string) {
					texts.push(text);
				}
			};
		},
		writeFile({ fileName }) {
			written.push(fileName);
		}
	};

	return { pptx, written, texts };
}

describe('PPTX export adapter', () => {
	const hymn = hymns.find((candidate) => candidate.number === 100)!;
	const friday = new Date(2026, 10, 6);

	it('dates the file to the following Sabbath', () => {
		expect(formatDate(nextSabbath(friday))).toBe('2026-11-07');
	});

	it('writes one file named with date, prefix and padded number', () => {
		expect(exportFileName(hymn, 'AH', friday)).toBe(
			'2026-11-07 AH100 Great Is Thy Faithfulness'
		);
	});

	it('draws every arranged slide through the injected writer', async () => {
		const { pptx, written, texts } = fakePptx();
		await exportSong(hymn, { pptx, now: friday });

		expect(written).toHaveLength(1);
		expect(texts).toContain('AH100: Great Is Thy Faithfulness');
		expect(texts.some((text) => text.includes('Ø'))).toBe(true);
	});
});
