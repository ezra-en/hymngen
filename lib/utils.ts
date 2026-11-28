/** Joins conditional class names. Tailwind conflicts are avoided by convention. */
export type ClassValue = string | false | null | undefined;

export function cn(...classes: ClassValue[]): string {
	return classes.filter(Boolean).join(' ');
}
