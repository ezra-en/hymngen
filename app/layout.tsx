import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { ServiceWorkerRegistrar } from '@/components/pwa/service-worker-registrar';
import { ThemeProvider } from '@/components/theme/theme-provider';
import { ThemedToaster } from '@/components/theme/themed-toaster';
import { themeInitScript } from '@/lib/theme';
import './globals.css';

export const metadata: Metadata = {
	title: 'HymnGen',
	description: 'PowerPoint generator for songs in the SDA Hymnal.'
};

export const viewport: Viewport = {
	width: 'device-width',
	initialScale: 1,
	viewportFit: 'cover'
};

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<link rel="icon" href="/icons/icon-32.png" sizes="32x32" type="image/png" />
				<link rel="apple-touch-icon" href="/icons/icon-180.png" />
				<link rel="manifest" href="/manifest.webmanifest" />
				{/* Slide faces: preload the Latin subset so the deck paints in the exported face. */}
				<link
					rel="preload"
					href="/fonts/albert-sans-latin.woff2"
					as="font"
					type="font/woff2"
					crossOrigin="anonymous"
				/>
				<link
					rel="preload"
					href="/fonts/montserrat-latin.woff2"
					as="font"
					type="font/woff2"
					crossOrigin="anonymous"
				/>
				<meta name="theme-color" content="#faf9f7" media="(prefers-color-scheme: light)" />
				<meta name="theme-color" content="#12151c" media="(prefers-color-scheme: dark)" />
				{/* Applies the stored theme before first paint — no light flash. */}
				<script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
			</head>
			<body className="min-h-dvh">
				<ThemeProvider>
					{children}
					<ThemedToaster />
				</ThemeProvider>
				<ServiceWorkerRegistrar />
			</body>
		</html>
	);
}
