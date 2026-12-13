import { defineConfig } from 'vite';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

// Saat `npm run dev`, tiru fungsi serverless Vercel: /api/<nama> -> api/<nama>.js
function localApi() {
  return {
    name: 'local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const m = /^\/api\/([a-z0-9-]+)(?:\?.*)?$/i.exec(req.url || '');
        if (!m) return next();
        try {
          const mod = await server.ssrLoadModule(resolve(`api/${m[1]}.js`));
          let raw = '';
          for await (const chunk of req) raw += chunk;
          try { req.body = raw ? JSON.parse(raw) : undefined; } catch { req.body = undefined; }
          res.status = (c) => { res.statusCode = c; return res; };
          res.json = (o) => { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(o)); return res; };
          await mod.default(req, res);
        } catch (e) {
          console.error(e);
          res.statusCode = e.code === 'ENOENT' ? 404 : 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, message: 'Kesalahan server lokal.' }));
        }
      });
    },
  };
}

export default defineConfig({ base: './', plugins: [localApi()], server: { port: 5173 }, build: { outDir: 'dist', chunkSizeWarningLimit: 700 } });
