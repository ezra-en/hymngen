'use client';

import { useCallback, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { applyTheme, resolveTheme, type Theme } from '@/lib/theme';
import {
	getPrefersDarkSnapshot,
	getServerPrefersDarkSnapshot,
	getServerThemeSnapshot,
	getThemeSnapshot,
	subscribeTheme,
	writeTheme
} from '@/lib/theme-client';
import { ThemeContext } from './theme-context';

export function ThemeProvider({ children }: { children: ReactNode }) {
	const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot);
	const prefersDark = useSyncExternalStore(
		subscribeTheme,
		getPrefersDarkSnapshot,
		getServerPrefersDarkSnapshot
	);
	const resolvedTheme = resolveTheme(theme, prefersDark);

	// The inline head script already painted this; the effect keeps it in sync
	// with later changes (toggle, OS change, other tab).
	useEffect(() => {
		applyTheme(resolvedTheme, document.documentElement);
	}, [resolvedTheme]);

	const setTheme = useCallback((next: Theme) => writeTheme(next), []);

	const value = useMemo(
		() => ({ theme, resolvedTheme, setTheme }),
		[theme, resolvedTheme, setTheme]
	);

	return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
