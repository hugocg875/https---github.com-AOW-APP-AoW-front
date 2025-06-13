const webpack = require('webpack');
const { InjectManifest } = require('workbox-webpack-plugin');

module.exports = function override(config) {
	const fallback = config.resolve.fallback || {};
	Object.assign(fallback, {
		crypto: require.resolve('crypto-browserify'),
		stream: require.resolve('stream-browserify'),
		assert: require.resolve('assert'),
		http: require.resolve('stream-http'),
		https: require.resolve('https-browserify'),
		os: require.resolve('os-browserify'),
		url: require.resolve('url'),
		vm: require.resolve("vm-browserify")
	});
	config.resolve.fallback = fallback;

	// Workbox para precaching
	config.plugins = (config.plugins || []).concat([
		new webpack.ProvidePlugin({
			process: 'process/browser',
			Buffer: ['buffer', 'Buffer'],
		}),
		new InjectManifest({
			swSrc: './src/service-worker.js',
			swDest: 'service-worker.js',
			maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
		}),
	]);

	config.ignoreWarnings = [/Failed to parse source map/];

	config.module.rules.push({
		test: /\.(js|mjs|jsx)$/,
		enforce: 'pre',
		loader: require.resolve('source-map-loader'),
		resolve: {
			fullySpecified: false,
		},
	});

	return config;
};
