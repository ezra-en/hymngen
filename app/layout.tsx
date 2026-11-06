import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Toaster } from 'sonner';
import './globals.css';

export const metadata: Metadata = {
	title: 'HymnGen',
	description: 'PowerPoint generator for songs in the SDA Hymnal.'
};

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="en">
			<body className="min-h-screen bg-neutral-50 text-neutral-900">
				{children}
				<Toaster />
			</body>
		</html>
	);
}
