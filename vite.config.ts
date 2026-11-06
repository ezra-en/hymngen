import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [sveltekit()],
	preview: {
		host: '127.0.0.1',
		port: 8471,
		allowedHosts: ['.trycloudflare.com']
	},
	test: {
		include: ['src/**/*.{test,spec}.{js,ts}']
	}
});
