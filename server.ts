import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';

function loadFirebaseApiKey(): string {
  try {
    const cfgPath = path.join(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      return typeof parsed?.apiKey === 'string' ? parsed.apiKey.trim() : '';
    }
  } catch {}
  return '';
}

function timingSafeEqualSha256(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hb = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(ha, hb);
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const firebaseApiKey = loadFirebaseApiKey();

  const runtimeHmacSecret =
    process.env.BACKUP_API_SECRET?.trim() ||
    process.env.OWNER_MASTER_PASSCODE?.trim() ||
    crypto.randomBytes(32).toString('hex');

  const verifiedTokenCache = new Map<string, { uid: string; email: string; exp: number }>();
  const ownerPasscodeAttempts = new Map<string, { count: number; resetAt: number }>();

  const allowedOrigins = new Set<string>(
    [
      process.env.APP_URL?.trim(),
      'https://localhost',
      'http://localhost',
      'capacitor://localhost',
    ].filter((v): v is string => Boolean(v))
  );

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    next();
  });

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (allowedOrigins.has(origin)) return callback(null, true);
        if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
          return callback(null, true);
        }
        if (origin.endsWith('.aistudio.google.com') || origin.endsWith('.run.app')) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '100mb' }));
  app.use(express.urlencoded({ limit: '100mb', extended: true }));

  function issueOwnerSessionToken(): string {
    const exp = Date.now() + 12 * 60 * 60 * 1000;
    const payload = Buffer.from(JSON.stringify({ role: 'owner', exp })).toString('base64url');
    const sig = crypto.createHmac('sha256', runtimeHmacSecret).update(payload).digest('base64url');
    return `${payload}.${sig}`;
  }

  function verifyOwnerSessionToken(token: string | undefined): boolean {
    if (!token || !token.includes('.')) return false;
    const [payload, sig] = token.split('.');
    if (!payload || !sig) return false;
    const expectedSig = crypto.createHmac('sha256', runtimeHmacSecret).update(payload).digest('base64url');
    if (!timingSafeEqualSha256(sig, expectedSig)) return false;
    try {
      const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      return decoded?.role === 'owner' && typeof decoded?.exp === 'number' && decoded.exp > Date.now();
    } catch {
      return false;
    }
  }

  async function verifyFirebaseIdToken(idToken: string): Promise<{ uid: string; email: string } | null> {
    if (!idToken || !firebaseApiKey) return null;
    const tokenKey = crypto.createHash('sha256').update(idToken).digest('hex');
    const cached = verifiedTokenCache.get(tokenKey);
    if (cached && cached.exp > Date.now()) {
      return { uid: cached.uid, email: cached.email };
    }
    try {
      const resp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        }
      );
      if (!resp.ok) return null;
      const json: any = await resp.json();
      const user = json?.users?.[0];
      if (!user?.localId) return null;
      const entry = {
        uid: String(user.localId),
        email: String(user.email || ''),
        exp: Date.now() + 5 * 60 * 1000,
      };
      if (verifiedTokenCache.size > 200) verifiedTokenCache.clear();
      verifiedTokenCache.set(tokenKey, entry);
      return { uid: entry.uid, email: entry.email };
    } catch {
      return null;
    }
  }

  async function requireBackupAuth(req: Request, res: Response, next: NextFunction) {
    const backupSecret = process.env.BACKUP_API_SECRET?.trim();
    const providedSecret = req.header('x-backup-secret')?.trim();
    if (backupSecret && providedSecret && timingSafeEqualSha256(providedSecret, backupSecret)) {
      return next();
    }

    const ownerToken = req.header('x-owner-session')?.trim();
    if (verifyOwnerSessionToken(ownerToken)) {
      return next();
    }

    const authHeader = req.header('authorization') || '';
    if (authHeader.toLowerCase().startsWith('bearer ')) {
      const bearer = authHeader.slice(7).trim();
      const verified = await verifyFirebaseIdToken(bearer);
      if (verified) {
        return next();
      }
    }

    return res.status(401).json({
      success: false,
      error: 'غير مصرح بالوصول إلى النسخ الاحتياطي. يلزم تسجيل الدخول أولاً.',
    });
  }

  // Server-side owner passcode verification (requires OWNER_MASTER_PASSCODE in environment Secrets)
  app.post('/api/owner/verify-passcode', (req, res) => {
    const configuredPasscode = process.env.OWNER_MASTER_PASSCODE?.trim();
    if (!configuredPasscode) {
      return res.status(503).json({
        success: false,
        notConfigured: true,
        error: 'التحقق بالرمز غير مفعّل؛ يرجى تسجيل الدخول بحساب Google الخاص بالمالك.',
      });
    }

    const clientIp = String(req.ip || req.socket?.remoteAddress || 'local');
    const now = Date.now();
    const record = ownerPasscodeAttempts.get(clientIp);
    if (record && record.resetAt > now && record.count >= 5) {
      return res.status(429).json({
        success: false,
        error: 'تم تجاوز الحد الأقصى لمحاولات الدخول. يرجى المحاولة بعد 15 دقيقة.',
      });
    }

    const candidate = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!candidate || !timingSafeEqualSha256(candidate, configuredPasscode)) {
      const nextCount = record && record.resetAt > now ? record.count + 1 : 1;
      ownerPasscodeAttempts.set(clientIp, {
        count: nextCount,
        resetAt: record && record.resetAt > now ? record.resetAt : now + 15 * 60 * 1000,
      });
      return res.status(401).json({
        success: false,
        error: 'رمز المرور الخاص بالمالك غير صحيح!',
      });
    }

    ownerPasscodeAttempts.delete(clientIp);
    return res.json({
      success: true,
      ownerToken: issueOwnerSessionToken(),
    });
  });

  // Local File Database Backup endpoints (قاعدة بيانات النظام)
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  function getBackupFilePath(req: Request): string {
    const authHeader = req.header('authorization') || '';
    let identifier = 'default_user';
    if (authHeader.toLowerCase().startsWith('bearer ')) {
      // We can use a secure hash of the token or client identifier
      const token = authHeader.slice(7).trim();
      identifier = crypto.createHash('sha256').update(token).digest('hex').slice(0, 24);
    } else {
      const ownerToken = req.header('x-owner-session')?.trim();
      if (ownerToken) {
        identifier = 'owner_' + crypto.createHash('sha256').update(ownerToken).digest('hex').slice(0, 24);
      }
    }
    const safeName = `قاعدة بيانات النظام_${identifier}.json`;
    return path.join(process.cwd(), safeName);
  }

  app.get('/api/backup/status', requireBackupAuth, (req, res) => {
    try {
      const backupPath = getBackupFilePath(req);
      if (fs.existsSync(backupPath)) {
        const stats = fs.statSync(backupPath);
        res.json({
          exists: true,
          lastModified: stats.mtime.toISOString(),
          size: stats.size,
          path: path.basename(backupPath)
        });
      } else {
        res.json({
          exists: false,
          path: path.basename(backupPath)
        });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message || String(err) });
    }
  });

  app.get('/api/backup', requireBackupAuth, (req, res) => {
    try {
      const backupPath = getBackupFilePath(req);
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

  app.post('/api/backup', requireBackupAuth, (req, res) => {
    try {
      const data = req.body;
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return res.status(400).json({ success: false, error: 'بيانات النسخة الاحتياطية غير صالحة' });
      }
      const backupPath = getBackupFilePath(req);
      fs.writeFileSync(backupPath, JSON.stringify(data, null, 2), 'utf8');

      return res.json({
        success: true,
        message: 'تم حفظ قاعدة بيانات النظام بنجاح على القرص',
        path: path.basename(backupPath),
        timestamp: new Date().toISOString()
      });
    } catch (err: any) {
      console.error('Local backup failed:', err);
      return res.status(500).json({ success: false, error: err.message || String(err) });
    }
  });

  // Universal Download Proxy Endpoint (bypasses iframe blob download restrictions via native HTTP Content-Disposition)
  app.post('/api/export/download', (req, res) => {
    try {
      const { fileName, fileDataBase64, mimeType, textContent } = req.body || {};
      const safeBaseName = path.basename(String(fileName || 'export.dat'))
        .replace(/[\r\n\0"\\/<>:|?*]/g, '_')
        .slice(0, 180) || 'export.dat';
      const encodedName = encodeURIComponent(safeBaseName);
      const rawMime = String(mimeType || 'application/octet-stream').split(';')[0].trim().toLowerCase();
      const disallowedMimes = new Set(['text/html', 'application/xhtml+xml', 'image/svg+xml', 'application/javascript', 'text/javascript']);
      const safeMime = disallowedMimes.has(rawMime) ? 'application/octet-stream' : rawMime;

      res.setHeader('Content-Type', safeMime);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', `attachment; filename="${encodedName}"; filename*=UTF-8''${encodedName}`);

      if (typeof textContent === 'string' && textContent.length > 0) {
        return res.send(Buffer.from(textContent, 'utf8'));
      }
      if (typeof fileDataBase64 === 'string' && fileDataBase64.length > 0) {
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
  app.get(['/api/download/apk', '/api/download/app-release.apk', '/api/download/smart_account.apk'], (_req, res) => {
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
