import { describe, expect, it } from 'vitest';
import {
	applyTheme,
	DEFAULT_THEME,
	isTheme,
	parseTheme,
	resolveTheme,
	THEME_STORAGE_KEY,
	themeInitScript
} from '@/lib/theme';

describe('theme preference', () => {
	it('only accepts the three known values', () => {
		expect(isTheme('light')).toBe(true);
		expect(isTheme('dark')).toBe(true);
		expect(isTheme('system')).toBe(true);
		expect(isTheme('sepia')).toBe(false);
		expect(isTheme(null)).toBe(false);
	});

	it('falls back to system for missing or junk storage', () => {
		expect(parseTheme(null)).toBe(DEFAULT_THEME);
		expect(parseTheme(undefined)).toBe(DEFAULT_THEME);
		expect(parseTheme('sepia')).toBe('system');
		expect(parseTheme('dark')).toBe('dark');
	});

	it('resolves system against the OS preference', () => {
		expect(resolveTheme('system', true)).toBe('dark');
		expect(resolveTheme('system', false)).toBe('light');
	});

	it('keeps an explicit preference regardless of the OS', () => {
		expect(resolveTheme('light', true)).toBe('light');
		expect(resolveTheme('dark', false)).toBe('dark');
	});

	it('toggles the dark class on the root element', () => {
		const calls: Array<[string, boolean]> = [];
		const root = {
			classList: {
				toggle: (name: string, force: boolean) => calls.push([name, force])
			}
		} as unknown as HTMLElement;

		applyTheme('dark', root);
		applyTheme('light', root);

		expect(calls).toEqual([
			['dark', true],
			['dark', false]
		]);
	});
});

function runsWith(stored: string | null, prefersDark: boolean): boolean {
	const classes = new Set<string>();
	const documentElement = {
		classList: {
			toggle(name: string, force: boolean) {
				if (force) classes.add(name);
				else classes.delete(name);
			}
		}
	};
	const localStorage = { getItem: () => stored };
	const matchMedia = () => ({ matches: prefersDark });

	new Function('localStorage', 'matchMedia', 'document', themeInitScript)(
		localStorage,
		matchMedia,
		{ documentElement }
	);
	return classes.has('dark');
}

describe('pre-paint theme script', () => {
	it('reads the same storage key the provider writes', () => {
		expect(themeInitScript).toContain(THEME_STORAGE_KEY);
	});

	it('honors stored dark and light over the OS', () => {
		expect(runsWith('dark', false)).toBe(true);
		expect(runsWith('light', true)).toBe(false);
	});

	it('follows the OS when nothing (or junk) is stored', () => {
		expect(runsWith(null, true)).toBe(true);
		expect(runsWith(null, false)).toBe(false);
		expect(runsWith('sepia', true)).toBe(true);
	});

	it('does not throw when storage is blocked', () => {
		const documentElement = { classList: { toggle() {} } };
		const localStorage = {
			getItem() {
				throw new Error('blocked');
			}
		};
		expect(() =>
			new Function('localStorage', 'matchMedia', 'document', themeInitScript)(
				localStorage,
				() => ({ matches: true }),
				{ documentElement }
			)
		).not.toThrow();
	});
});
