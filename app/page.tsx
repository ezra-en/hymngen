import { Music4 } from 'lucide-react';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { Workspace } from '@/components/workspace/Workspace';

export default function Home() {
	return (
		<div className="flex min-h-dvh flex-col">
			<header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
				<div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
					<div className="flex items-center gap-2.5">
						<span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
							<Music4 className="h-4 w-4" aria-hidden="true" />
						</span>
						<div className="leading-tight">
							<h1 className="text-sm font-semibold tracking-tight">HymnGen</h1>
							<p className="text-[11px] text-muted-foreground">SDA Hymnal → slides</p>
						</div>
					</div>
					<div className="ml-auto">
						<ThemeToggle />
					</div>
				</div>
			</header>

			<main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
				<Workspace />
			</main>

			<footer className="border-t border-border">
				<p className="mx-auto w-full max-w-6xl px-4 py-4 text-[11px] text-muted-foreground sm:px-6">
					Slide text from the SDA Hymnal. Exports are dated to the coming Sabbath.
				</p>
			</footer>
		</div>
	);
}
