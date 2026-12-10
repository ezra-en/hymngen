/**
 * Static export for Vercel previews.
 *
 * vinext's `output: 'export'` prerender hook does not run under this Vite 8 /
 * rolldown build, so we snapshot the production server instead. The app has a
 * single route, which makes this exact: boot `vinext start`, fetch `/`, and
 * write the SSR HTML next to the hashed client assets.
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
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

async function collectFiles(dir, prefix = '') {
	const entries = await readdir(dir, { withFileTypes: true });
	const urls = [];

	for (const entry of entries) {
		const entryUrl = `${prefix}/${entry.name}`;
		if (entry.isDirectory()) {
			urls.push(...(await collectFiles(join(dir, entry.name), entryUrl)));
		} else if (entry.name !== 'sw.js' && !entry.name.endsWith('.map')) {
			urls.push(entryUrl);
		}
	}

	return urls;
}

/**
 * Bake the hashed asset list into the service worker. `cache.addAll` on install
 * is what makes the app usable offline after the first visit.
 */
async function injectServiceWorker() {
	const swPath = join(outDir, 'sw.js');
	const files = (await collectFiles(outDir)).toSorted();
	const precache = ['/', ...files.filter((file) => file !== '/index.html')];
	const version = createHash('sha256').update(precache.join('\n')).digest('hex').slice(0, 12);
	const source = await readFile(swPath, 'utf8');

	if (
		!source.includes('__HYMN_BUILD_VERSION__') ||
		!source.includes('/* __HYMN_PRECACHE__ */ []')
	) {
		throw new Error('sw.js is missing its build placeholders');
	}

	await writeFile(
		swPath,
		source
			.replace('__HYMN_BUILD_VERSION__', version)
			.replace('/* __HYMN_PRECACHE__ */ []', JSON.stringify(precache))
	);

	return { version, count: precache.length };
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

	const sw = await injectServiceWorker();
	console.log(
		`Static export ready: dist/static (${html.length} bytes of HTML, ` +
			`${sw.count} precached files, cache ${sw.version})`
	);
} catch (error) {
	if (stderr) process.stderr.write(stderr);
	throw error;
} finally {
	server.kill('SIGTERM');
}
