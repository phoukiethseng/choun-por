// @hutch cli=0.31.0 cottontail=0.7.3
export default {
	packageManager: "bun",
	electrobun: {
		version: "2.0.8",
	},
	scripts: {
		install: ["hutch", "install", "--frozen-lockfile"],
		"update:lock": ["hutch", "install"],
		// Rebuild the view bundle, then launch and relaunch on changes.
		"desktop:dev": "hutch electrobun prepare && bun x vite build --mode desktop && hutch electrobun dev --watch",
		// Vite HMR against the dev server; the native window is not relaunched.
		// Port 5174 keeps desktop HMR separate from the web dev server on 5173.
		"desktop:hmr-vite": "hutch electrobun prepare && bun x vite --mode desktop --port 5174 --strictPort",
		"desktop:start": "hutch electrobun prepare && bun x vite build --mode desktop && hutch electrobun dev",
		"desktop:dev:hmr": [
			"bun",
			"x",
			"concurrently",
			"hutch run desktop:hmr-vite",
			"hutch run desktop:start",
		],
		"desktop:build": "hutch electrobun prepare && bun x vite build --mode desktop && hutch electrobun build --env=stable",
		"desktop:build:canary": "hutch electrobun prepare && bun x vite build --mode desktop && hutch electrobun build --env=canary",
	},
};
