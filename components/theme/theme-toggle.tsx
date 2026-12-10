'use client';

import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import { THEMES, THEME_LABELS, type Theme } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { useTheme } from './theme-context';

const ICONS: Record<Theme, LucideIcon> = {
	light: Sun,
	dark: Moon,
	system: Monitor
};

export function ThemeToggle() {
	const { theme, setTheme } = useTheme();

	return (
		<div
			role="group"
			aria-label="Color theme"
			className="inline-flex items-center gap-0.5 rounded-lg border border-border bg-muted/70 p-0.5"
		>
			{THEMES.map((option) => {
				const Icon = ICONS[option];
				const active = theme === option;
				const label = THEME_LABELS[option];

				return (
					<button
						key={option}
						type="button"
						onClick={() => setTheme(option)}
						aria-pressed={active}
						aria-label={`${label} theme`}
						title={`${label} theme`}
						className={cn(
							'inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors',
							active
								? 'bg-card text-foreground shadow-sm'
								: 'text-muted-foreground hover:text-foreground'
						)}
					>
						<Icon className="h-4 w-4" aria-hidden="true" />
					</button>
				);
			})}
		</div>
	);
}
