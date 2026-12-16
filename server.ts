import express from 'express';
import cors from 'cors';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  // CORS: only explicitly allowlisted origins may call the API cross-origin.
  // The bundled app is served from the same origin, so it needs no CORS headers.
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.use(cors({ origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)) }));
  app.use(express.json({ limit: '100mb' }));
  app.use(express.urlencoded({ limit: '100mb', extended: true }));

  // Rejects cross-site requests to sensitive endpoints (backup read/write, file export).
  // Browsers send Sec-Fetch-Site on every request; same-origin app calls pass.
  const requireSameOrigin: express.RequestHandler = (req, res, next) => {
    const fetchSite = req.headers['sec-fetch-site'];
    if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
      return res.status(403).json({ error: 'Cross-site request blocked' });
    }
    const origin = req.headers.origin;
    if (!fetchSite && origin) {
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      let originHost = '';
      try { originHost = new URL(origin).host; } catch { /* invalid origin */ }
      if (originHost !== host) {
        return res.status(403).json({ error: 'Cross-origin request blocked' });
      }
    }
    return next();
  };
  app.use(['/api/backup', '/api/export'], requireSameOrigin);

  // Only these MIME types are echoed back as-is. Anything else (HTML, SVG, XML, JS...)
  // is forced to a binary download so user-supplied content cannot run on this origin.
  const SAFE_DOWNLOAD_MIME_TYPES = new Set([
    'application/json',
    'application/pdf',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.android.package-archive',
    'application/zip',
    'text/csv',
    'text/plain',
  ]);

  // Local File Database Backup endpoints (قاعدة بيانات النظام)
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/api/backup/status', (req, res) => {
    try {
      const backupPath = path.join(process.cwd(), 'قاعدة بيانات النظام.json');
      if (fs.existsSync(backupPath)) {
        const stats = fs.statSync(backupPath);
        res.json({
          exists: true,
          lastModified: stats.mtime.toISOString(),
          size: stats.size,
          path: 'قاعدة بيانات النظام.json'
        });
      } else {
        res.json({
          exists: false,
          path: 'قاعدة بيانات النظام.json'
        });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message || String(err) });
    }
  });

  app.get('/api/backup', (req, res) => {
    try {
      const backupPath = path.join(process.cwd(), 'قاعدة بيانات النظام.json');
      if (fs.existsSync(backupPath)) {
        const content = fs.readFileSync(backupPath, 'utf8');
        res.setHeader('Content-Type', 'application/json');
        res.send(content);
      } else {
        res.status(404).json({ error: 'ملف النسخ الاحتياطي غير موجود حالياً' });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message || String(err) });
    }
  });

  app.post('/api/backup', (req, res) => {
    try {
      const data = req.body;
      const backupPath = path.join(process.cwd(), 'قاعدة بيانات النظام.json');
      fs.writeFileSync(backupPath, JSON.stringify(data, null, 2), 'utf8');
      
      res.json({ 
        success: true, 
        message: 'تم حفظ قاعدة بيانات النظام بنجاح على القرص',
        path: 'قاعدة بيانات النظام.json',
        timestamp: new Date().toISOString()
      });
    } catch (err: any) {
      console.error('Local backup failed:', err);
      res.status(500).json({ success: false, error: err.message || String(err) });
    }
  });

  // Universal Download Proxy Endpoint (bypasses iframe blob download restrictions via native HTTP Content-Disposition)
  app.post('/api/export/download', (req, res) => {
    try {
      const { fileName, fileDataBase64, mimeType, textContent } = req.body;
      const rawName = fileName || 'export.dat';
      const encodedName = encodeURIComponent(rawName);
      
      const baseMime = typeof mimeType === 'string' ? mimeType.split(';')[0].trim().toLowerCase() : '';
      const safeMime = SAFE_DOWNLOAD_MIME_TYPES.has(baseMime) ? baseMime : 'application/octet-stream';
      res.setHeader('Content-Type', safeMime);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', `attachment; filename="${encodedName}"; filename*=UTF-8''${encodedName}`);
      
      if (textContent) {
        return res.send(Buffer.from(textContent, 'utf8'));
      }
      if (fileDataBase64) {
        const buffer = Buffer.from(fileDataBase64, 'base64');
        return res.send(buffer);
      }
      return res.status(400).send('No file content');
    } catch (err: any) {
      console.error('Download proxy error:', err);
      return res.status(500).send(err.message || 'Download error');
    }
  });

  // Direct APK Download Gateway
  app.get(['/api/download/apk', '/api/download/app-release.apk', '/api/download/smart_account.apk'], (req, res) => {
    const directGitHubApkUrl = 'https://github.com/azamfahd/account20/releases/download/latest-v2/app-release.apk';
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', 'attachment; filename="smart_account.apk"');
    res.redirect(directGitHubApkUrl);
  });

  // Vite middleware
  if (process.env.NODE_ENV !== 'production') {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        // Dev only: allow the platform preview host (mirrors vite.config.ts preview.allowedHosts)
        allowedHosts: true,
        hmr: disableHmr ? false : { server: httpServer },
        ...(disableHmr ? { ws: false as const } : {}),
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = fs.existsSync(path.join(process.cwd(), 'dist'))
      ? path.join(process.cwd(), 'dist')
      : path.join(process.cwd(), 'build');
    app.use(express.static(distPath));
    app.use((req, res, next) => {
      if (req.method === 'GET' && !req.path.startsWith('/api')) {
        res.sendFile(path.join(distPath, 'index.html'));
      } else {
        next();
      }
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
