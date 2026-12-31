import type { ElectrobunConfig } from "electrobun";

export default {
	app: {
		name: "Choun Por",
		identifier: "com.chounpor.studio",
		version: "1.0.0",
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
