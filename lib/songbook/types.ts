import { z } from 'zod';

export const icoInfoSchema = z.object({
	type: z.string(),
	value: z.string()
});

export const icoStanzaSchema = z.object({
	type: z.literal('Verse'),
	verseNo: z.string(),
	lines: z.string().array()
});
export type icoStanza = z.infer<typeof icoStanzaSchema>;

export const icoRefrainSchema = z.object({
	type: z.literal('Refrain'),
	lines: z.string().array()
});
export type icoRefrain = z.infer<typeof icoRefrainSchema>;

export const icoVerseSchema = z.discriminatedUnion('type', [icoStanzaSchema, icoRefrainSchema]);
export type icoVerse = z.infer<typeof icoVerseSchema>;

/** One presentable unit of Hymn text. The ` Ø` marker on the final slide signals end-of-song. */
export interface Slide {
	text: string;
	name?: string;
}

export const icoHymnSchema = z.object({
	number: z.number(),
	title: z.string(),
	/**
	 * Optional explicit stanza order, e.g. "R V2 R V3 R V4". Tokens are `R`
	 * (refrain) or a verse number (`V2` or `2`). Omit to interleave the refrain
	 * after every verse.
	 */
	order: z.string().optional(),
	verses: icoVerseSchema.array(),
	info: icoInfoSchema.array()
});
export type icoHymn = z.infer<typeof icoHymnSchema>;

export const icoSongbookSchema = z.object({
	name: z.string(),
	copyright: z.string(),
	prefix: z.string(),
	hymns: icoHymnSchema.array()
});
export type icoSongbook = z.infer<typeof icoSongbookSchema>;
