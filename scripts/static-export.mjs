/**
 * Static export for Vercel previews.
 *
 * vinext's `output: 'export'` prerender hook does not run under this Vite 8 /
 * rolldown build, so we snapshot the production server instead. The app has a
 * single route, which makes this exact: boot `vinext start`, fetch `/`, and
 * write the SSR HTML next to the hashed client assets.
 */
import { spawn } from 'node:child_process';
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'dist/static');
const clientDir = join(root, 'dist/client');
const bin = join(root, 'node_modules/.bin/vinext');
const port = Number(process.env.STATIC_EXPORT_PORT ?? 4319);
const url = `http://127.0.0.1:${port}/`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForServer(child, timeoutMs = 60_000) {
	const deadline = Date.now() + timeoutMs;
	while (Date.now() < deadline) {
		if (child.exitCode !== null) throw new Error(`vinext start exited with ${child.exitCode}`);
		try {
			const response = await fetch(url);
			if (response.ok) return response.text();
		} catch {
			// Not listening yet.
		}
		await sleep(250);
	}
	throw new Error(`vinext start did not respond within ${timeoutMs}ms`);
}

await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });

const server = spawn(bin, ['start'], {
	cwd: root,
	env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' },
	stdio: ['ignore', 'pipe', 'pipe']
});

let stderr = '';
server.stderr.on('data', (chunk) => {
	stderr += chunk;
});

try {
	const html = await waitForServer(server);
	await writeFile(join(outDir, 'index.html'), html);
	await cp(clientDir, outDir, {
		recursive: true,
		filter: (source) => !source.split(/[\\/]/).includes('.vite')
	});
	console.log(`Static export ready: dist/static (${html.length} bytes of HTML)`);
} catch (error) {
	if (stderr) process.stderr.write(stderr);
	throw error;
} finally {
	server.kill('SIGTERM');
}
