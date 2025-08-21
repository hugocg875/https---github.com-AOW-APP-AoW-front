// config-overrides.js
const webpack = require('webpack');
const TerserPlugin = require('terser-webpack-plugin');

// --- webpack override (tu código + mejoras OOM) ---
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

  // 1) Minificador con menos RAM (evita OOM)
  if (config.optimization && Array.isArray(config.optimization.minimizer)) {
    config.optimization.minimizer = config.optimization.minimizer.map((min) => {
      if (min && min.constructor && min.constructor.name === 'TerserPlugin') {
        return new TerserPlugin({
          parallel: false,
          extractComments: false,
          terserOptions: {
            compress: { passes: 1, pure_funcs: ['console.debug'] },
          },
        });
      }
      return min;
    });
  }

  // 2) Ignorar locales de moment (reduce tamaño)
  config.plugins.push(
    new webpack.IgnorePlugin({ resourceRegExp: /^\.\/locale$/, contextRegExp: /moment$/ })
  );

  // 3) Desactivar ESLint en build si así lo indica el entorno (Vercel)
  if (process.env.DISABLE_ESLINT_PLUGIN === 'true') {
    config.plugins = (config.plugins || []).filter(
      (p) => !(p && p.constructor && p.constructor.name === 'ESLintWebpackPlugin')
    );
  }

  // 4) Desactivar source maps si GENERATE_SOURCEMAP=false
  if (process.env.GENERATE_SOURCEMAP === 'false') {
    config.devtool = false;
  }

  return config;
}

// --- devServer override: migra onBefore/onAfter -> setupMiddlewares ---
function overrideDevServer(devServerConfig) {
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
