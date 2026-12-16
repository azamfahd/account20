var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_cors = __toESM(require("cors"), 1);
var import_http = __toESM(require("http"), 1);
var import_path = __toESM(require("path"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_crypto = __toESM(require("crypto"), 1);
var import_vite = require("vite");
function loadFirebaseApiKey() {
  try {
    const cfgPath = import_path.default.join(process.cwd(), "firebase-applet-config.json");
    if (import_fs.default.existsSync(cfgPath)) {
      const parsed = JSON.parse(import_fs.default.readFileSync(cfgPath, "utf8"));
      return typeof parsed?.apiKey === "string" ? parsed.apiKey.trim() : "";
    }
  } catch {
  }
  return "";
}
function timingSafeEqualSha256(a, b) {
  const ha = import_crypto.default.createHash("sha256").update(a, "utf8").digest();
  const hb = import_crypto.default.createHash("sha256").update(b, "utf8").digest();
  return import_crypto.default.timingSafeEqual(ha, hb);
}
async function startServer() {
  const app = (0, import_express.default)();
  const httpServer = import_http.default.createServer(app);
  const firebaseApiKey = loadFirebaseApiKey();
  const runtimeHmacSecret = process.env.BACKUP_API_SECRET?.trim() || process.env.OWNER_MASTER_PASSCODE?.trim() || import_crypto.default.randomBytes(32).toString("hex");
  const verifiedTokenCache = /* @__PURE__ */ new Map();
  const ownerPasscodeAttempts = /* @__PURE__ */ new Map();
  const allowedOrigins = new Set(
    [
      process.env.APP_URL?.trim(),
      "https://localhost",
      "http://localhost",
      "capacitor://localhost"
    ].filter((v) => Boolean(v))
  );
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    next();
  });
  app.use(
    (0, import_cors.default)({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (allowedOrigins.has(origin)) return callback(null, true);
        if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
          return callback(null, true);
        }
        if (origin.endsWith(".aistudio.google.com") || origin.endsWith(".run.app")) {
          return callback(null, true);
        }
        return callback(new Error("Not allowed by CORS"));
      },
      credentials: true
    })
  );
  app.use(import_express.default.json({ limit: "100mb" }));
  app.use(import_express.default.urlencoded({ limit: "100mb", extended: true }));
  function issueOwnerSessionToken() {
    const exp = Date.now() + 12 * 60 * 60 * 1e3;
    const payload = Buffer.from(JSON.stringify({ role: "owner", exp })).toString("base64url");
    const sig = import_crypto.default.createHmac("sha256", runtimeHmacSecret).update(payload).digest("base64url");
    return `${payload}.${sig}`;
  }
  function verifyOwnerSessionToken(token) {
    if (!token || !token.includes(".")) return false;
    const [payload, sig] = token.split(".");
    if (!payload || !sig) return false;
    const expectedSig = import_crypto.default.createHmac("sha256", runtimeHmacSecret).update(payload).digest("base64url");
    if (!timingSafeEqualSha256(sig, expectedSig)) return false;
    try {
      const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
      return decoded?.role === "owner" && typeof decoded?.exp === "number" && decoded.exp > Date.now();
    } catch {
      return false;
    }
  }
  async function verifyFirebaseIdToken(idToken) {
    if (!idToken || !firebaseApiKey) return null;
    const tokenKey = import_crypto.default.createHash("sha256").update(idToken).digest("hex");
    const cached = verifiedTokenCache.get(tokenKey);
    if (cached && cached.exp > Date.now()) {
      return { uid: cached.uid, email: cached.email };
    }
    try {
      const resp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken })
        }
      );
      if (!resp.ok) return null;
      const json = await resp.json();
      const user = json?.users?.[0];
      if (!user?.localId) return null;
      const entry = {
        uid: String(user.localId),
        email: String(user.email || ""),
        exp: Date.now() + 5 * 60 * 1e3
      };
      if (verifiedTokenCache.size > 200) verifiedTokenCache.clear();
      verifiedTokenCache.set(tokenKey, entry);
      return { uid: entry.uid, email: entry.email };
    } catch {
      return null;
    }
  }
  async function requireBackupAuth(req, res, next) {
    const backupSecret = process.env.BACKUP_API_SECRET?.trim();
    const providedSecret = req.header("x-backup-secret")?.trim();
    if (backupSecret && providedSecret && timingSafeEqualSha256(providedSecret, backupSecret)) {
      return next();
    }
    const ownerToken = req.header("x-owner-session")?.trim();
    if (verifyOwnerSessionToken(ownerToken)) {
      return next();
    }
    const authHeader = req.header("authorization") || "";
    if (authHeader.toLowerCase().startsWith("bearer ")) {
      const bearer = authHeader.slice(7).trim();
      const verified = await verifyFirebaseIdToken(bearer);
      if (verified) {
        return next();
      }
    }
    return res.status(401).json({
      success: false,
      error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D \u0628\u0627\u0644\u0648\u0635\u0648\u0644 \u0625\u0644\u0649 \u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A. \u064A\u0644\u0632\u0645 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0623\u0648\u0644\u0627\u064B."
    });
  }
  app.post("/api/owner/verify-passcode", (req, res) => {
    const configuredPasscode = process.env.OWNER_MASTER_PASSCODE?.trim();
    if (!configuredPasscode) {
      return res.status(503).json({
        success: false,
        notConfigured: true,
        error: "\u0627\u0644\u062A\u062D\u0642\u0642 \u0628\u0627\u0644\u0631\u0645\u0632 \u063A\u064A\u0631 \u0645\u0641\u0639\u0651\u0644\u061B \u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0628\u062D\u0633\u0627\u0628 Google \u0627\u0644\u062E\u0627\u0635 \u0628\u0627\u0644\u0645\u0627\u0644\u0643."
      });
    }
    const clientIp = String(req.ip || req.socket?.remoteAddress || "local");
    const now = Date.now();
    const record = ownerPasscodeAttempts.get(clientIp);
    if (record && record.resetAt > now && record.count >= 5) {
      return res.status(429).json({
        success: false,
        error: "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 \u0644\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0627\u0644\u062F\u062E\u0648\u0644. \u064A\u0631\u062C\u0649 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0628\u0639\u062F 15 \u062F\u0642\u064A\u0642\u0629."
      });
    }
    const candidate = typeof req.body?.passcode === "string" ? req.body.passcode.trim() : "";
    if (!candidate || !timingSafeEqualSha256(candidate, configuredPasscode)) {
      const nextCount = record && record.resetAt > now ? record.count + 1 : 1;
      ownerPasscodeAttempts.set(clientIp, {
        count: nextCount,
        resetAt: record && record.resetAt > now ? record.resetAt : now + 15 * 60 * 1e3
      });
      return res.status(401).json({
        success: false,
        error: "\u0631\u0645\u0632 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062E\u0627\u0635 \u0628\u0627\u0644\u0645\u0627\u0644\u0643 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D!"
      });
    }
    ownerPasscodeAttempts.delete(clientIp);
    return res.json({
      success: true,
      ownerToken: issueOwnerSessionToken()
    });
  });
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", timestamp: (/* @__PURE__ */ new Date()).toISOString() });
  });
  app.get("/api/backup/status", requireBackupAuth, (_req, res) => {
    try {
      const backupPath = import_path.default.join(process.cwd(), "\u0642\u0627\u0639\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0646\u0638\u0627\u0645.json");
      if (import_fs.default.existsSync(backupPath)) {
        const stats = import_fs.default.statSync(backupPath);
        res.json({
          exists: true,
          lastModified: stats.mtime.toISOString(),
          size: stats.size,
          path: "\u0642\u0627\u0639\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0646\u0638\u0627\u0645.json"
        });
      } else {
        res.json({
          exists: false,
          path: "\u0642\u0627\u0639\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0646\u0638\u0627\u0645.json"
        });
      }
    } catch (err) {
      res.status(500).json({ error: err.message || String(err) });
    }
  });
  app.get("/api/backup", requireBackupAuth, (_req, res) => {
    try {
      const backupPath = import_path.default.join(process.cwd(), "\u0642\u0627\u0639\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0646\u0638\u0627\u0645.json");
      if (import_fs.default.existsSync(backupPath)) {
        const content = import_fs.default.readFileSync(backupPath, "utf8");
        res.setHeader("Content-Type", "application/json");
        res.send(content);
      } else {
        res.status(404).json({ error: "\u0645\u0644\u0641 \u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F \u062D\u0627\u0644\u064A\u0627\u064B" });
      }
    } catch (err) {
      res.status(500).json({ error: err.message || String(err) });
    }
  });
  app.post("/api/backup", requireBackupAuth, (req, res) => {
    try {
      const data = req.body;
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        return res.status(400).json({ success: false, error: "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0646\u0633\u062E\u0629 \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629" });
      }
      const backupPath = import_path.default.join(process.cwd(), "\u0642\u0627\u0639\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0646\u0638\u0627\u0645.json");
      import_fs.default.writeFileSync(backupPath, JSON.stringify(data, null, 2), "utf8");
      return res.json({
        success: true,
        message: "\u062A\u0645 \u062D\u0641\u0638 \u0642\u0627\u0639\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0646\u0638\u0627\u0645 \u0628\u0646\u062C\u0627\u062D \u0639\u0644\u0649 \u0627\u0644\u0642\u0631\u0635",
        path: "\u0642\u0627\u0639\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0646\u0638\u0627\u0645.json",
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      });
    } catch (err) {
      console.error("Local backup failed:", err);
      return res.status(500).json({ success: false, error: err.message || String(err) });
    }
  });
  app.post("/api/export/download", (req, res) => {
    try {
      const { fileName, fileDataBase64, mimeType, textContent } = req.body || {};
      const safeBaseName = import_path.default.basename(String(fileName || "export.dat")).replace(/[\r\n\0"\\/<>:|?*]/g, "_").slice(0, 180) || "export.dat";
      const encodedName = encodeURIComponent(safeBaseName);
      const rawMime = String(mimeType || "application/octet-stream").split(";")[0].trim().toLowerCase();
      const disallowedMimes = /* @__PURE__ */ new Set(["text/html", "application/xhtml+xml", "image/svg+xml", "application/javascript", "text/javascript"]);
      const safeMime = disallowedMimes.has(rawMime) ? "application/octet-stream" : rawMime;
      res.setHeader("Content-Type", safeMime);
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Disposition", `attachment; filename="${encodedName}"; filename*=UTF-8''${encodedName}`);
      if (typeof textContent === "string" && textContent.length > 0) {
        return res.send(Buffer.from(textContent, "utf8"));
      }
      if (typeof fileDataBase64 === "string" && fileDataBase64.length > 0) {
        const buffer = Buffer.from(fileDataBase64, "base64");
        return res.send(buffer);
      }
      return res.status(400).send("No file content");
    } catch (err) {
      console.error("Download proxy error:", err);
      return res.status(500).send(err.message || "Download error");
    }
  });
  app.get(["/api/download/apk", "/api/download/app-release.apk", "/api/download/smart_account.apk"], (_req, res) => {
    const directGitHubApkUrl = "https://github.com/azamfahd/account20/releases/download/latest-v2/app-release.apk";
    res.setHeader("Content-Type", "application/vnd.android.package-archive");
    res.setHeader("Content-Disposition", 'attachment; filename="smart_account.apk"');
    res.redirect(directGitHubApkUrl);
  });
  if (process.env.NODE_ENV !== "production") {
    const disableHmr = process.env.DISABLE_HMR === "true";
    const vite = await (0, import_vite.createServer)({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server: httpServer },
        ...disableHmr ? { ws: false } : {}
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_fs.default.existsSync(import_path.default.join(process.cwd(), "dist")) ? import_path.default.join(process.cwd(), "dist") : import_path.default.join(process.cwd(), "build");
    app.use(import_express.default.static(distPath));
    app.use((req, res, next) => {
      if (req.method === "GET" && !req.path.startsWith("/api")) {
        res.sendFile(import_path.default.join(distPath, "index.html"));
      } else {
        next();
      }
    });
  }
  const PORT = Number(process.env.PORT) || 3e3;
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
