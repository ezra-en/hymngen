'use client';

import { Toaster } from 'sonner';
import { useTheme } from './theme-context';

export function ThemedToaster() {
	const { resolvedTheme } = useTheme();
	return (
		<Toaster
			theme={resolvedTheme}
			position="bottom-right"
			richColors
			closeButton
			toastOptions={{ className: 'font-sans' }}
		/>
	);
}
