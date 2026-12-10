import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'icon' | 'icon-sm';

const BASE =
	'inline-flex items-center justify-center gap-2 rounded-md border font-medium transition-colors disabled:pointer-events-none disabled:opacity-50';

const VARIANTS: Record<Variant, string> = {
	primary: 'border-transparent bg-primary text-primary-foreground hover:bg-primary-hover',
	secondary: 'border-border bg-card text-card-foreground hover:bg-muted',
	ghost:
		'border-transparent bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground',
	danger: 'border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/90'
};

const SIZES: Record<Size, string> = {
	sm: 'h-8 px-3 text-xs',
	md: 'h-10 px-4 text-sm',
	icon: 'h-9 w-9',
	'icon-sm': 'h-8 w-8'
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: Variant;
	size?: Size;
}

export function Button({
	className,
	variant = 'secondary',
	size = 'md',
	type = 'button',
	...props
}: ButtonProps) {
	return (
		<button
			type={type}
			className={cn(BASE, VARIANTS[variant], SIZES[size], className)}
			{...props}
		/>
	);
}
