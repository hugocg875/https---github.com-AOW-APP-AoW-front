// config-overrides.js
const webpack = require('webpack');
const { InjectManifest } = require('workbox-webpack-plugin');

// --- webpack override (tu código actual) ---
function override(config) {
  const fallback = config.resolve.fallback || {};
  Object.assign(fallback, {
    crypto: require.resolve('crypto-browserify'),
    stream: require.resolve('stream-browserify'),
    assert: require.resolve('assert'),
    http: require.resolve('stream-http'),
    https: require.resolve('https-browserify'),
    os: require.resolve('os-browserify'),
    url: require.resolve('url'),
    vm: require.resolve('vm-browserify'),
  });
  config.resolve.fallback = fallback;

  config.plugins = (config.plugins || []).concat([
    new webpack.ProvidePlugin({
      process: 'process/browser',
      Buffer: ['buffer', 'Buffer'],
    }),
  ]);

  config.ignoreWarnings = [/Failed to parse source map/];

  config.module.rules.push({
    test: /\.(js|mjs|jsx)$/,
    enforce: 'pre',
    loader: require.resolve('source-map-loader'),
    resolve: { fullySpecified: false },
  });

  return config;
}

// --- devServer override: migra onBefore/onAfter -> setupMiddlewares ---
function overrideDevServer(devServerConfig) {
  // Si CRA/react-scripts metió opciones deprecated, las migramos aquí
  if (
    typeof devServerConfig.onBeforeSetupMiddleware === 'function' ||
    typeof devServerConfig.onAfterSetupMiddleware === 'function'
  ) {
    const before = devServerConfig.onBeforeSetupMiddleware;
    const after = devServerConfig.onAfterSetupMiddleware;

    devServerConfig.setupMiddlewares = (middlewares, devServer) => {
      if (typeof before === 'function') before(devServer);
      if (typeof after === 'function') after(devServer);
      return middlewares;
    };

    delete devServerConfig.onBeforeSetupMiddleware;
    delete devServerConfig.onAfterSetupMiddleware;
  }
  return devServerConfig;
}

// Export compatible con react-app-rewired
module.exports = {
  webpack: override,
  devServer: overrideDevServer,
};
