const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function (app) {
    console.log('[setupProxy.js] Registering /api proxy middleware...');

    app.use(
        '/api',
        createProxyMiddleware({
            target: 'https://api.xn--vi-sant-hya.com',
            changeOrigin: true,
            secure: true,
            logLevel: 'debug',
            onProxyReq: (proxyReq, req, res) => {
                console.log(`[Proxy] ${req.method} ${req.url}`);
                // Spoof headers to satisfy backend CORS checks
                proxyReq.setHeader('Origin', 'https://www.xn--vi-sant-hya.com');
                proxyReq.setHeader('Referer', 'https://www.xn--vi-sant-hya.com/');
            },
            onProxyRes: (proxyRes, req, res) => {
                console.log(`[Proxy] Response: ${proxyRes.statusCode} for ${req.url}`);
            },
            onError: (err, req, res) => {
                console.error('[Proxy] Error:', err.message);
            }
        })
    );

    console.log('[setupProxy.js] Proxy middleware registered successfully.');
};
