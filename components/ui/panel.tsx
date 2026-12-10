import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Panel({
	title,
	description,
	actions,
	children,
	className
}: {
	title?: string;
	description?: string;
	actions?: ReactNode;
	children: ReactNode;
	className?: string;
}) {
	return (
		<section
			className={cn('flex flex-col gap-3 rounded-xl border border-border bg-card p-4', className)}
		>
			{(title || actions) && (
				<div className="flex items-start justify-between gap-2">
					{title && (
						<div className="flex flex-col gap-0.5">
							<h2 className="text-sm font-semibold tracking-tight">{title}</h2>
							{description && <p className="text-xs text-muted-foreground">{description}</p>}
						</div>
					)}
					{actions}
				</div>
			)}
			{children}
		</section>
	);
}
