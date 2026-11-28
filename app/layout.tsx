import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ThemeProvider } from '@/components/theme/theme-provider';
import { ThemedToaster } from '@/components/theme/themed-toaster';
import { themeInitScript } from '@/lib/theme';
import './globals.css';

export const metadata: Metadata = {
	title: 'HymnGen',
	description: 'PowerPoint generator for songs in the SDA Hymnal.'
};

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				{/* Applies the stored theme before first paint — no light flash. */}
				<script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
			</head>
			<body className="min-h-dvh">
				<ThemeProvider>
					{children}
					<ThemedToaster />
				</ThemeProvider>
			</body>
		</html>
	);
}
