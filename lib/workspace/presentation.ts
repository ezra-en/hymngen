/**
 * Presentation behavior over a Slide deck element: fullscreen + clipboard.
 * Pure DOM calls behind a small interface; state stays with the caller.
 */

/** Toggle fullscreen on the deck element. Resolves true when presenting. */
export async function toggleFullscreen(element: HTMLElement): Promise<boolean> {
	if (document.fullscreenElement) {
		await document.exitFullscreen();
		return false;
	}
	await element.requestFullscreen();
	return true;
}

/** Copy slide text to the clipboard. Rejects when the clipboard is unavailable. */
export async function copySlideText(text: string): Promise<void> {
	await navigator.clipboard.writeText(text);
}
