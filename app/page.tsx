import { Workspace } from '@/components/workspace/Workspace';

export default function Home() {
	return (
		<main className="flex min-h-screen justify-center p-6">
			<div className="flex w-full max-w-3xl flex-col gap-3">
				<Workspace />
			</div>
		</main>
	);
}
