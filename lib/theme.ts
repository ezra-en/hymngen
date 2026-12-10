/**
 * Theme preference: pure logic shared by the pre-paint script, the provider
 * and the tests. No DOM access at module scope.
 */

export const THEME_STORAGE_KEY = 'hymngen-theme';

export const THEMES = ['light', 'dark', 'system'] as const;
export type Theme = (typeof THEMES)[number];
export type ResolvedTheme = 'light' | 'dark';

export const DEFAULT_THEME: Theme = 'system';

export const THEME_LABELS: Record<Theme, string> = {
	light: 'Light',
	dark: 'Dark',
	system: 'System'
};

export function isTheme(value: unknown): value is Theme {
	return typeof value === 'string' && (THEMES as readonly string[]).includes(value);
}

/** A stored value is untrusted: anything unrecognized falls back to System. */
export function parseTheme(value: string | null | undefined): Theme {
	return isTheme(value) ? value : DEFAULT_THEME;
}

/** The concrete theme a preference resolves to right now. */
export function resolveTheme(theme: Theme, prefersDark: boolean): ResolvedTheme {
	if (theme === 'system') return prefersDark ? 'dark' : 'light';
	return theme;
}

/** The `dark` class is the single switch; `color-scheme` follows it in CSS. */
export function applyTheme(resolved: ResolvedTheme, root: HTMLElement): void {
	root.classList.toggle('dark', resolved === 'dark');
}

/**
 * Runs in <head> before first paint so a dark preference never flashes light.
 * Kept as a string so the layout can inline it without a client component.
 */
export const themeInitScript = `(function(){try{var s=localStorage.getItem('${THEME_STORAGE_KEY}');var d=s==='dark'||(s!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;
