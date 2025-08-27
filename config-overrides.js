// config-overrides.js
const webpack = require('webpack');
const TerserPlugin = require('terser-webpack-plugin');

// --- webpack override (polyfills, OOM, source-maps, etc.) ---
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

  // Evita ruido por mapas de origen de dependencias
  config.ignoreWarnings = [/Failed to parse source map/];

  // Source-map-loader antes de compilar (para depurar dependencias)
  config.module.rules.push({
    test: /\.(js|mjs|jsx)$/,
    enforce: 'pre',
    loader: require.resolve('source-map-loader'),
    resolve: { fullySpecified: false },
  });

  // 1) Minificador con menos RAM (evita OOM) y limpia console.debug en build
  if (config.optimization && Array.isArray(config.optimization.minimizer)) {
    config.optimization.minimizer = config.optimization.minimizer.map(min => {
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

  // 2) Ignorar locales de moment (reduce bundle)
  config.plugins.push(
    new webpack.IgnorePlugin({ resourceRegExp: /^\.\/locale$/, contextRegExp: /moment$/ })
  );

  // 3) Desactivar ESLint en build si lo indica el entorno (Vercel / CI)
  if (process.env.DISABLE_ESLINT_PLUGIN === 'true') {
    config.plugins = (config.plugins || []).filter(
      p => !(p && p.constructor && p.constructor.name === 'ESLintWebpackPlugin')
    );
  }

  // 4) Desactivar source maps si GENERATE_SOURCEMAP=false
  if (process.env.GENERATE_SOURCEMAP === 'false') {
    config.devtool = false;
  } else {
    // Sourcemaps completos para herramientas de análisis
    config.devtool = 'source-map';
  }
  return config;

  // 5) SplitChunks agresivo + runtime único (mejor caché y menos JS inicial)
  config.optimization = {
    ...config.optimization,
    splitChunks: {
      chunks: 'all',
      maxInitialRequests: 25,
      minSize: 20000,
      cacheGroups: {
        react:   { test: /[\\/]node_modules[\\/](react|react-dom|react-router-dom)[\\/]/, name: 'vendor-react', priority: 25, enforce: true },
        chakra:  { test: /[\\/]node_modules[\\/]@chakra-ui[\\/]/,                              name: 'vendor-chakra', priority: 22, enforce: true },
        maps:    { test: /[\\/]node_modules[\\/]@vis\\.gl[\\/]react-google-maps[\\/]/,         name: 'vendor-gmaps',  priority: 22, enforce: true },
        recharts:{ test: /[\\/]node_modules[\\/]recharts[\\/]/,                                name: 'vendor-recharts',priority: 22, enforce: true },
        rtsp:    { test: /[\\/]node_modules[\\/]rtsp-relay[\\/]/,                              name: 'vendor-rtsp',    priority: 22, enforce: true },

        // ⬇️ divide el "vendor" gigante en librerías muy pesadas
        quill:   { test: /[\\/]node_modules[\\/](react-quill|quill)[\\/]/,                     name: 'vendor-quill',   priority: 30, enforce: true },
        tiptap:  { test: /[\\/]node_modules[\\/]@tiptap[\\/]/,                                 name: 'vendor-tiptap',  priority: 30, enforce: true },
        tinymce: { test: /[\\/]node_modules[\\/]@tinymce[\\/]/,                                 name: 'vendor-tinymce', priority: 30, enforce: true },
        pdfjs:   { test: /[\\/]node_modules[\\/]pdfjs-dist[\\/]/,                              name: 'vendor-pdfjs',   priority: 28, enforce: true },
        pdf:     { test: /[\\/]node_modules[\\/](pdf-lib|html2pdf\\.js)[\\/]/,                 name: 'vendor-pdf',     priority: 28, enforce: true },

        // fallback general
        vendors: { test: /[\\/]node_modules[\\/]/, name: 'vendor', priority: 1 }
      },
    },
    runtimeChunk: 'single',
  };

  return config;
}

// --- devServer override: migra onBefore/onAfter -> setupMiddlewares ---
function overrideDevServer(devServerConfig) {
  const hadBefore = typeof devServerConfig.onBeforeSetupMiddleware === 'function';
  const hadAfter = typeof devServerConfig.onAfterSetupMiddleware === 'function';
  const prevSetup = devServerConfig.setupMiddlewares;

  if (hadBefore || hadAfter || typeof prevSetup === 'function') {
    const before = devServerConfig.onBeforeSetupMiddleware;
    const after = devServerConfig.onAfterSetupMiddleware;

    devServerConfig.setupMiddlewares = (middlewares, devServer) => {
      // --- Equivalente a onBeforeSetupMiddleware ---
      if (hadBefore) before(devServer);

      // Respetar cualquier setupMiddlewares previo
      if (typeof prevSetup === 'function') {
        const maybe = prevSetup(middlewares, devServer);
        if (Array.isArray(maybe)) {
          middlewares = maybe;
        }
      }

      // --- Equivalente a onAfterSetupMiddleware ---
      if (hadAfter) after(devServer);

      return middlewares;
    };

    // Limpieza de propiedades deprecadas
    delete devServerConfig.onBeforeSetupMiddleware;
    delete devServerConfig.onAfterSetupMiddleware;
  }

  return devServerConfig;
}

// Export compatible con react-app-rewired
module.exports = {
  webpack: override,
  // Usar la forma "configFunction => (proxy, allowedHost) => config"
  devServer: (configFunction) => {
    return (proxy, allowedHost) => {
      const devServerConfig = configFunction(proxy, allowedHost);

      const hadBefore = typeof devServerConfig.onBeforeSetupMiddleware === 'function';
      const hadAfter = typeof devServerConfig.onAfterSetupMiddleware === 'function';
      const prevSetup = devServerConfig.setupMiddlewares;

      if (hadBefore || hadAfter || typeof prevSetup === 'function') {
        const before = devServerConfig.onBeforeSetupMiddleware;
        const after = devServerConfig.onAfterSetupMiddleware;

        devServerConfig.setupMiddlewares = (middlewares, devServer) => {
          // Equivalente a onBeforeSetupMiddleware
          if (hadBefore) before(devServer);

          // Respetar cualquier setupMiddlewares previo
          if (typeof prevSetup === 'function') {
            const maybe = prevSetup(middlewares, devServer);
            if (Array.isArray(maybe)) {
              middlewares = maybe;
            }
          }

          // Equivalente a onAfterSetupMiddleware
          if (hadAfter) after(devServer);

          return middlewares;
        };

        // Eliminar propiedades deprecadas para que no aparezca el warning
        delete devServerConfig.onBeforeSetupMiddleware;
        delete devServerConfig.onAfterSetupMiddleware;
      }

      return devServerConfig;
    };
  },
};
