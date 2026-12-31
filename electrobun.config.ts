import type { ElectrobunConfig } from "electrobun";

// Stable builds use GitHub's latest-release redirect. Canary builds point at
// the rolling `canary` pre-release, because /releases/latest excludes
// pre-releases. Set CHOUNPOR_UPDATE_BASE_URL to test against a local HTTPS
// host or another static bucket.
const buildEnv = process.env.ELECTROBUN_BUILD_ENV;
const updateBaseUrl =
	process.env.CHOUNPOR_UPDATE_BASE_URL?.trim() ||
	(buildEnv === "canary"
		? "https://github.com/phoukiethseng/choun-por/releases/download/canary"
		: "https://github.com/phoukiethseng/choun-por/releases/latest/download");

export default {
	app: {
		name: "Choun Por",
		identifier: "com.chounpor.studio",
		version: "0.1.0-beta.1",
	},
	release: {
		baseUrl: updateBaseUrl,
		generatePatch: true,
	},
	build: {
		mainProcess: "bun",
		bun: {
			entrypoint: "desktop/main.ts",
		},
		// `vite build --mode desktop` writes the whole app to dist/; copy the
		// HTML, hashed assets, self-hosted fonts, images and icons into the bundle.
		copy: {
			"dist/index.html": "views/mainview/index.html",
			"dist/assets": "views/mainview/assets",
			"dist/fonts": "views/mainview/fonts",
			"dist/images": "views/mainview/images",
			"dist/icons": "views/mainview/icons",
			"dist/favicon.svg": "views/mainview/favicon.svg",
		},
		// Ignore Vite output in watch mode — HMR handles view rebuilds separately.
		watchIgnore: ["dist/**"],
		// WebView2 on Windows is Chromium, the engine exports are tested in.
		// Icons are generated from public/icons/icon-512.png; see README.
		win: {
			bundleCEF: false,
			icon: "desktop/assets/icon.ico",
		},
		// WKWebView (macOS) and WebKitGTK (Linux) can differ from Chromium for
		// html-to-image / canvas export, so bundle Electrobun's pinned Chromium
		// there until native exports are verified on those engines.
		mac: {
			bundleCEF: true,
			defaultRenderer: "cef",
			icons: "desktop/assets/icon.iconset",
		},
		linux: {
			bundleCEF: true,
			defaultRenderer: "cef",
			icon: "desktop/assets/icon.png",
		},
	},
} satisfies ElectrobunConfig;
