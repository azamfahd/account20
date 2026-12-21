/**
 * updateService.ts
 * Synchronized Repository & Release Verification System for Web/PWA & Android APK:
 * 1. Reads the exact runtime version from the compiled bundle (Web/PWA) or Capacitor App.getInfo() (Android APK)
 * 2. Verifies updates directly via verification manifest files:
 *    - Android APK: GitHub Releases (latest-v2) version.json & release metadata for azamfahd/account20
 *    - Web / PWA: Live origin /version.json verification manifest (bypassing Service Worker cache)
 * 3. Guarantees zero false-positive update alerts when running the latest version
 */

import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';

export interface ApkUpdateProgress {
  status: 'idle' | 'downloading' | 'downloaded' | 'installing' | 'permission_required' | 'error';
  progress: number;
  downloadedBytes?: number;
  totalBytes?: number;
  errorMessage?: string;
}

interface NativeAppUpdaterPlugin {
  downloadAndInstall(options: { url: string }): Promise<{
    installed?: boolean;
    needsPermission?: boolean;
    hasCachedApk?: boolean;
    busy?: boolean;
    message?: string;
  }>;
  installCachedApk(): Promise<{
    installed?: boolean;
    needsPermission?: boolean;
    hasCachedApk?: boolean;
    message?: string;
  }>;
  addListener(
    eventName: 'downloadProgress',
    listenerFunc: (event: {
      status?: string;
      progress?: number;
      downloadedBytes?: number;
      totalBytes?: number;
    }) => void
  ): Promise<PluginListenerHandle>;
}

const NativeAppUpdater = registerPlugin<NativeAppUpdaterPlugin>('NativeAppUpdater');

export const GITHUB_REPO = 'azamfahd/account20';
export const GITHUB_RELEASES_PAGE_URL = `https://github.com/${GITHUB_REPO}/releases`;
export const GITHUB_RELEASES_API_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases/tags/latest-v2`;
export const GITHUB_RAW_VERSION_URL = `https://raw.githubusercontent.com/${GITHUB_REPO}/main/public/version.json`;

let cachedReleaseApkUrl: string | null = null;

export interface GitHubReleaseAsset {
  name: string;
  browser_download_url: string;
  size: number;
  download_count: number;
  created_at: string;
}

export interface GitHubReleaseInfo {
  tag_name: string;
  versionName: string;
  versionCode?: number;
  name: string;
  body: string;
  published_at: string;
  html_url: string;
  assets: GitHubReleaseAsset[];
  apkUrl: string;
  hasDirectApk: boolean;
  repo: string;
}

export interface VersionInfo {
  version: string;
  versionCode: number;
  buildNumber?: number;
  releaseDate?: string;
  appName?: string;
  updateUrl: string;
  minSupportedVersion?: string;
  releaseNotes?: string;
  features?: string[];
}

export interface InstalledVersionInfo {
  version: string;
  versionCode: number;
  isNative: boolean;
}

export interface UpdateCheckResult {
  hasUpdate: boolean;
  verified: boolean;
  updateType: 'OTA' | 'APK_FULL' | 'NONE';
  currentVersion: string;
  currentVersionCode: number;
  latestVersion: string;
  latestVersionCode: number;
  updateUrl: string;
  releaseNotes: string;
  features: string[];
  isNativeApp: boolean;
  githubRelease?: GitHubReleaseInfo;
  source: 'GITHUB_RELEASE' | 'WEB_MANIFEST' | 'REPO_MANIFEST' | 'OFFLINE';
  publishedAt?: string;
  hasDirectApk?: boolean;
  errorMessage?: string;
}

const LOCAL_STORAGE_VERSION_STR_KEY = 'app_installed_version_str';
const LOCAL_STORAGE_VERSION_CODE_KEY = 'app_installed_version_code';

export const UPDATE_SAFETY_NOTICE =
  'التحديث آمن ويثبت فوق النسخة الحالية مع الحفاظ التام على بياناتك وفواتيرك.';

export const DEFAULT_CLEAN_UPDATE_MESSAGE =
  'يتوفر إصدار أحدث يتضمن تحسينات في الأداء وإصلاحات عامة للنظام.';

/**
 * Strips all URLs, repository names, tags, and technical release metadata
 * so users inside the app never see any external link or repository address.
 */
export function sanitizeReleaseNotesForUser(raw?: string | null, fallback = DEFAULT_CLEAN_UPDATE_MESSAGE): string {
  if (!raw || typeof raw !== 'string') return fallback;

  const withoutMarkdownLinks = raw.replace(/\[([^\]]+)\]\((?:https?:\/\/|www\.)[^)]+\)/gi, '$1');
  const blockedLinePattern =
    /(https?:\/\/|www\.|github\.com|githubusercontent\.com|gitlab\.com|bitbucket\.org|رابط\s*(التنزيل|التحميل|المستودع|الإصدار)|مستودع|latest-v\d+|versioncode|رقم\s*البناء|download\s*(link|url)|release\s*tag|tag\s*:|شهادة\s*مختلفة|مفتاح\s*latest)/i;

  const cleanedLines = withoutMarkdownLinks
    .replace(/\r/g, '')
    .split('\n')
    .map((line) =>
      line
        .replace(/^#{1,6}\s*/g, '')
        .replace(/^[\-*•]+\s*/g, '')
        .replace(/\*\*/g, '')
        .replace(/`/g, '')
        .trim()
    )
    .filter((line) => line.length > 0 && !blockedLinePattern.test(line))
    .map((line) =>
      line
        .replace(/(?:https?:\/\/|www\.)\S+/gi, '')
        .replace(/\b[a-z0-9.-]*github[a-z0-9.-]*\S*/gi, '')
        .replace(/\s{2,}/g, ' ')
        .trim()
    )
    .filter((line) => line.length >= 4 && !/^[\d\s.\-:()v]+$/i.test(line));

  if (cleanedLines.length === 0) return fallback;
  return cleanedLines.slice(0, 3).join(' • ').slice(0, 260);
}

/**
 * Returns the exact build-time bundled version injected from public/version.json.
 */
export function getBundledWebVersion(): { version: string; versionCode: number } {
  const bundledVersion =
    typeof __BUNDLED_APP_VERSION__ !== 'undefined' && __BUNDLED_APP_VERSION__
      ? String(__BUNDLED_APP_VERSION__).replace(/^v/i, '').trim()
      : '1.0.0';
  const bundledCode =
    typeof __BUNDLED_VERSION_CODE__ !== 'undefined' && Number(__BUNDLED_VERSION_CODE__) > 0
      ? Number(__BUNDLED_VERSION_CODE__)
      : 1;
  return {
    version: bundledVersion,
    versionCode: bundledCode,
  };
}

/**
 * Synchronizes runtime installed version metadata cleanly across Web & Android APK.
 */
export async function getInstalledVersionInfo(): Promise<InstalledVersionInfo> {
  const bundled = getBundledWebVersion();
  let isNative = false;
  let currentVersion = bundled.version;
  let currentCode = bundled.versionCode;

  if (typeof window !== 'undefined') {
    const cap = (window as any).Capacitor;
    isNative = Boolean(
      cap?.isNativePlatform?.() ||
        cap?.getPlatform?.() === 'android' ||
        (window as any).isAndroidApp === true ||
        window.location.protocol.includes('capacitor') ||
        window.location.protocol.includes('ionic')
    );

    if (isNative && cap?.isNativePlatform?.()) {
      try {
        const { App: CapApp } = await import('@capacitor/app');
        const info = await CapApp.getInfo();
        if (info.version) {
          currentVersion = String(info.version).replace(/^v/i, '').trim();
        }
        const parsedBuild = info.build ? Number.parseInt(String(info.build), 10) : NaN;
        if (Number.isFinite(parsedBuild) && parsedBuild > 0) {
          currentCode = parsedBuild;
        }
      } catch (e) {
        console.warn('[UpdateService] Capacitor App.getInfo error:', e);
      }
    }

    try {
      localStorage.setItem(LOCAL_STORAGE_VERSION_STR_KEY, currentVersion);
      localStorage.setItem(LOCAL_STORAGE_VERSION_CODE_KEY, String(currentCode));
    } catch {
      // Ignore storage errors
    }
  }

  return {
    version: currentVersion,
    versionCode: currentCode,
    isNative,
  };
}

/**
 * Gets the direct APK download URL from GitHub Releases (latest-v2).
 */
export function getApkDownloadUrl(fallbackUrl?: string): string {
  if (
    fallbackUrl &&
    fallbackUrl.toLowerCase().includes(`github.com/${GITHUB_REPO}`) &&
    fallbackUrl.toLowerCase().includes('.apk')
  ) {
    return fallbackUrl;
  }
  if (cachedReleaseApkUrl) {
    return cachedReleaseApkUrl;
  }
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_APK_DOWNLOAD_URL) {
    const envUrl = import.meta.env.VITE_APK_DOWNLOAD_URL;
    if (envUrl && envUrl.includes(`github.com/${GITHUB_REPO}`) && envUrl.toLowerCase().includes('.apk')) {
      return envUrl;
    }
  }
  return `https://github.com/${GITHUB_REPO}/releases/download/latest-v2/app-release.apk`;
}

/**
 * Queries GitHub Releases API (tag: latest-v2) for Android APK release & version.json verification asset.
 */
export async function fetchGitHubLatestRelease(): Promise<GitHubReleaseInfo | null> {
  const repo = GITHUB_REPO;
  try {
    let data: any = null;

    try {
      const res = await fetch(`https://api.github.com/repos/${repo}/releases/tags/latest-v2?t=${Date.now()}`, {
        headers: {
          Accept: 'application/vnd.github.v3+json',
        },
        cache: 'no-store',
      });

      if (res.ok) {
        data = await res.json();
      }
    } catch (e) {
      console.warn(`[UpdateService] Release tag fetch error for ${repo}:`, e);
    }

    if (!data || !data.tag_name) {
      try {
        const listRes = await fetch(`https://api.github.com/repos/${repo}/releases?t=${Date.now()}`, {
          headers: {
            Accept: 'application/vnd.github.v3+json',
          },
          cache: 'no-store',
        });
        if (listRes.ok) {
          const list = await listRes.json();
          if (Array.isArray(list)) {
            data = list.find((release: any) => release.tag_name === 'latest-v2') || null;
          }
        }
      } catch (e) {
        console.warn(`[UpdateService] Releases list fetch error for ${repo}:`, e);
      }
    }

    if (data && data.tag_name) {
      const tagName = String(data.tag_name);
      const textSource = `${data.name || ''}\n${data.body || ''}`;

      const assets: GitHubReleaseAsset[] = Array.isArray(data.assets)
        ? data.assets.map((a: any) => ({
            name: a.name || '',
            browser_download_url: a.browser_download_url || '',
            size: a.size || 0,
            download_count: a.download_count || 0,
            created_at: a.created_at || '',
          }))
        : [];

      const apkAsset = assets.find(
        (a) => a.name.toLowerCase().endsWith('.apk') || a.browser_download_url.toLowerCase().endsWith('.apk')
      );

      const hasDirectApk = Boolean(apkAsset && apkAsset.browser_download_url);
      const apkUrl =
        hasDirectApk && apkAsset
          ? apkAsset.browser_download_url
          : `https://github.com/${repo}/releases/download/${tagName}/app-release.apk`;

      cachedReleaseApkUrl = apkUrl;

      let cleanVersion = '';
      let releaseVersionCode: number | undefined;

      // 1. Parse version & versionCode directly from release title/body (CORS-free & fast)
      const versionMatch = textSource.match(/v(\d+\.\d+\.\d+)/i);
      if (versionMatch?.[1]) {
        cleanVersion = versionMatch[1];
      }
      const codeMatch = textSource.match(/versionCode\s*[:=]\s*(\d+)/i);
      if (codeMatch?.[1]) {
        releaseVersionCode = Number.parseInt(codeMatch[1], 10);
      }

      // 2. Also attempt to verify directly against attached version.json asset when accessible
      const versionAsset = assets.find((a) => a.name.toLowerCase() === 'version.json');
      if (versionAsset?.browser_download_url) {
        try {
          const vRes = await fetch(versionAsset.browser_download_url, { cache: 'no-store' });
          if (vRes.ok) {
            const vData = await vRes.json();
            if (vData.version) cleanVersion = String(vData.version).replace(/^v/i, '').trim();
            if (vData.versionCode) releaseVersionCode = Number(vData.versionCode);
          }
        } catch {
          // Cross-origin redirect on github.com assets can be blocked in WebViews; title/body metadata remains valid.
        }
      }

      if (!cleanVersion) {
        cleanVersion = tagName.replace(/^v/i, '').trim();
      }

      return {
        tag_name: tagName,
        versionName: cleanVersion,
        versionCode: releaseVersionCode,
        name: sanitizeReleaseNotesForUser(data.name, `إصدار النظام (v${cleanVersion})`),
        body: sanitizeReleaseNotesForUser(data.body, DEFAULT_CLEAN_UPDATE_MESSAGE),
        published_at: data.published_at || new Date().toISOString(),
        html_url: data.html_url || `https://github.com/${repo}/releases/tag/${tagName}`,
        assets,
        apkUrl,
        hasDirectApk,
        repo,
      };
    }
  } catch (err) {
    console.warn(`[UpdateService] Failed to query repo ${repo}:`, err);
  }

  return null;
}

/**
 * Fetches live verification manifest (/version.json) from Web origin (NetworkOnly).
 */
export async function fetchRemoteVersionInfo(): Promise<VersionInfo | null> {
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
      },
    });
    if (!res.ok) {
      return null;
    }
    const data: VersionInfo = await res.json();
    if (data.updateUrl && typeof import.meta !== 'undefined' && import.meta.env?.VITE_APK_DOWNLOAD_URL) {
      data.updateUrl = import.meta.env.VITE_APK_DOWNLOAD_URL;
    }
    return data;
  } catch (err) {
    console.warn('[UpdateService] Error fetching /version.json:', err);
    return null;
  }
}

/**
 * Fetches raw public/version.json verification manifest from GitHub main branch as fallback.
 */
export async function fetchRepoManifestFallback(): Promise<VersionInfo | null> {
  try {
    const res = await fetch(`${GITHUB_RAW_VERSION_URL}?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data: VersionInfo = await res.json();
    return data;
  } catch {
    return null;
  }
}

/**
 * Checks for updates accurately by matching the active runtime version against its verification manifest:
 * - Android APK: matches installed APK version/versionCode against GitHub Release (latest-v2)
 * - Web / PWA: matches compiled bundle version/versionCode against live /version.json manifest
 */
export async function checkAppUpdates(): Promise<UpdateCheckResult> {
  const installed = await getInstalledVersionInfo();
  const currentVersion = installed.version;
  const currentCode = installed.versionCode;
  const isNative = installed.isNative;

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      hasUpdate: false,
      verified: false,
      updateType: 'NONE',
      currentVersion,
      currentVersionCode: currentCode,
      latestVersion: currentVersion,
      latestVersionCode: currentCode,
      updateUrl: getApkDownloadUrl(),
      releaseNotes: '',
      features: [],
      isNativeApp: isNative,
      source: 'OFFLINE',
      errorMessage: 'أنت غير متصل بالإنترنت حالياً. تعذر التحقق من التحديثات.',
    };
  }

  if (isNative) {
    const githubRelease = await fetchGitHubLatestRelease().catch(() => null);
    if (!githubRelease) {
      return {
        hasUpdate: false,
        verified: false,
        updateType: 'NONE',
        currentVersion,
        currentVersionCode: currentCode,
        latestVersion: currentVersion,
        latestVersionCode: currentCode,
        updateUrl: getApkDownloadUrl(),
        releaseNotes: '',
        features: [],
        isNativeApp: true,
        source: 'GITHUB_RELEASE',
        errorMessage: 'تعذر التحقق من التحديثات حالياً، تأكد من اتصال الإنترنت.',
      };
    }

    const remoteVersion = githubRelease.versionName || currentVersion;
    const remoteCode = githubRelease.versionCode ?? currentCode;
    const isSemverNewer =
      /^\d+\.\d+(\.\d+)?$/.test(remoteVersion) && compareSemver(remoteVersion, currentVersion) > 0;
    const isCodeNewer = Number.isFinite(remoteCode) && remoteCode > currentCode;
    const hasUpdate = isSemverNewer || isCodeNewer;

    return {
      hasUpdate,
      verified: true,
      updateType: hasUpdate ? 'APK_FULL' : 'NONE',
      currentVersion,
      currentVersionCode: currentCode,
      latestVersion: remoteVersion,
      latestVersionCode: remoteCode,
      updateUrl: githubRelease.apkUrl || getApkDownloadUrl(),
      releaseNotes: sanitizeReleaseNotesForUser(githubRelease.body, DEFAULT_CLEAN_UPDATE_MESSAGE),
      features: [],
      isNativeApp: true,
      githubRelease,
      source: 'GITHUB_RELEASE',
      publishedAt: githubRelease.published_at,
      hasDirectApk: githubRelease.hasDirectApk,
    };
  }

  // Web / PWA: compare compiled runtime version against live /version.json verification manifest
  const [webManifest, githubRelease] = await Promise.all([
    fetchRemoteVersionInfo().catch(() => null),
    fetchGitHubLatestRelease().catch(() => null),
  ]);

  let activeManifest = webManifest;
  let source: UpdateCheckResult['source'] = 'WEB_MANIFEST';

  if (!activeManifest) {
    activeManifest = await fetchRepoManifestFallback().catch(() => null);
    source = 'REPO_MANIFEST';
  }

  if (!activeManifest || !activeManifest.version) {
    return {
      hasUpdate: false,
      verified: false,
      updateType: 'NONE',
      currentVersion,
      currentVersionCode: currentCode,
      latestVersion: currentVersion,
      latestVersionCode: currentCode,
      updateUrl: githubRelease?.apkUrl || getApkDownloadUrl(),
      releaseNotes: '',
      features: [],
      isNativeApp: false,
      githubRelease: githubRelease || undefined,
      source,
      errorMessage: 'تعذر قراءة ملف التحقق من التحديثات حالياً.',
    };
  }

  const remoteVersion = String(activeManifest.version).replace(/^v/i, '').trim();
  const remoteCode = Number(activeManifest.versionCode) || currentCode;
  const isSemverNewer = compareSemver(remoteVersion, currentVersion) > 0;
  const isCodeNewer = remoteCode > currentCode;
  const hasUpdate = isSemverNewer || isCodeNewer;

  return {
    hasUpdate,
    verified: true,
    updateType: hasUpdate ? 'OTA' : 'NONE',
    currentVersion,
    currentVersionCode: currentCode,
    latestVersion: remoteVersion,
    latestVersionCode: remoteCode,
    updateUrl: githubRelease?.apkUrl || getApkDownloadUrl(activeManifest.updateUrl),
    releaseNotes: sanitizeReleaseNotesForUser(activeManifest.releaseNotes, DEFAULT_CLEAN_UPDATE_MESSAGE),
    features: (activeManifest.features || [])
      .map((f) => sanitizeReleaseNotesForUser(f, ''))
      .filter(Boolean),
    isNativeApp: false,
    githubRelease: githubRelease || undefined,
    source,
    publishedAt: activeManifest.releaseDate,
    hasDirectApk: githubRelease?.hasDirectApk ?? true,
  };
}

/**
 * Applies immediate in-place update for Web & PWA by refreshing Service Worker caches and reloading.
 */
export async function applyOTAUpdate(newVersionStr?: string, newVersionCode?: number): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    if (typeof navigator !== 'undefined' && navigator.onLine && 'caches' in window) {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter((name) => !name.includes('precache-v2'))
          .map((name) => caches.delete(name))
      );
    }
  } catch (err) {
    console.warn('[UpdateService] CacheStorage clear error:', err);
  }

  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (const reg of registrations) {
        if (reg.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        await reg.update().catch(() => {});
      }
    }
  } catch (err) {
    console.warn('[UpdateService] ServiceWorker update error:', err);
  }

  try {
    if (newVersionStr) {
      localStorage.setItem(LOCAL_STORAGE_VERSION_STR_KEY, newVersionStr);
    }
    if (newVersionCode) {
      localStorage.setItem(LOCAL_STORAGE_VERSION_CODE_KEY, String(newVersionCode));
    }
  } catch {}

  const targetUrl = new URL(window.location.href);
  targetUrl.searchParams.set('v_update', Date.now().toString());
  window.location.href = targetUrl.toString();
}

/**
 * Triggers APK download from GitHub Releases.
 */
export function downloadDirectAPK(targetUrl?: string): void {
  const url = targetUrl || getApkDownloadUrl();
  if (typeof window === 'undefined') return;

  const isDirectApk = url.toLowerCase().split('?')[0].endsWith('.apk') || url.toLowerCase().includes('.apk');

  if (!isDirectApk) {
    const target = url.startsWith('http') ? url : GITHUB_RELEASES_PAGE_URL;
    window.open(target, '_blank', 'noopener,noreferrer');
    return;
  }

  try {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      if (document.body.contains(link)) document.body.removeChild(link);
    }, 1000);
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

/**
 * Semantic version comparison helper
 */
export function compareSemver(v1: string, v2: string): number {
  const p1 = (v1 || '0').replace(/[^0-9.]/g, '').split('.').map(Number);
  const p2 = (v2 || '0').replace(/[^0-9.]/g, '').split('.').map(Number);
  for (let i = 0; i < Math.max(p1.length, p2.length); i++) {
    const num1 = p1[i] || 0;
    const num2 = p2[i] || 0;
    if (num1 > num2) return 1;
    if (num1 < num2) return -1;
  }
  return 0;
}

export interface ApkInstallResult {
  success: boolean;
  method: 'NATIVE_UPDATER' | 'ANDROID_BRIDGE' | 'CAPACITOR_APP' | 'CAPACITOR_FILE' | 'DIRECT_BROWSER' | 'FALLBACK';
  message: string;
  needsPermission?: boolean;
  hasCachedApk?: boolean;
  busy?: boolean;
}

/**
 * Retries opening the Android Package Installer for an already downloaded APK inside app cache.
 */
export async function installCachedAPK(): Promise<ApkInstallResult> {
  if (typeof window === 'undefined' || !Capacitor.isNativePlatform()) {
    return {
      success: false,
      method: 'FALLBACK',
      message: 'هذه الميزة متاحة فقط داخل تطبيق الأندرويد (APK).',
    };
  }
  try {
    const res = await NativeAppUpdater.installCachedApk();
    return {
      success: Boolean(res?.installed || res?.needsPermission),
      method: 'NATIVE_UPDATER',
      needsPermission: Boolean(res?.needsPermission),
      hasCachedApk: Boolean(res?.hasCachedApk),
      message: res?.message || 'تم فتح مثبت النظام لتثبيت التحديث.',
    };
  } catch (err: any) {
    return {
      success: false,
      method: 'NATIVE_UPDATER',
      message: err?.message || 'تعذر فتح ملف التحديث المحفوظ.',
    };
  }
}

/**
 * Universal Native In-Place APK Updater & Installer
 * Downloads the APK internally via NativeAppUpdater plugin and launches the Android Package Installer
 * directly via FileProvider while keeping all user data intact.
 */
export async function installDownloadedAPK(
  apkUrlOrPath?: string,
  onProgress?: (progress: ApkUpdateProgress) => void
): Promise<ApkInstallResult> {
  const url = apkUrlOrPath || getApkDownloadUrl();
  const fileName = url.split('/').pop()?.split('?')[0] || 'smart-pos-accounting.apk';
  const cleanFileName = fileName.endsWith('.apk') ? fileName : `${fileName}.apk`;

  if (typeof window === 'undefined') {
    return { success: false, method: 'FALLBACK', message: 'البيئة الحالية غير مدعومة' };
  }

  const win = window as any;
  const isCapNative =
    typeof Capacitor !== 'undefined' && (Capacitor.isNativePlatform?.() || win.Capacitor?.isNativePlatform?.());

  // 1. Primary path inside APK: internal download + direct FileProvider Package Installer
  if (isCapNative && /^https:\/\//i.test(url)) {
    let progressHandle: PluginListenerHandle | null = null;
    try {
      progressHandle = await NativeAppUpdater.addListener('downloadProgress', (evt) => {
        const rawStatus = evt?.status;
        const mappedStatus: ApkUpdateProgress['status'] =
          rawStatus === 'installing'
            ? 'installing'
            : rawStatus === 'downloaded'
              ? 'downloaded'
              : rawStatus === 'error'
                ? 'error'
                : 'downloading';
        onProgress?.({
          status: mappedStatus,
          progress: Math.max(0, Math.min(100, Number(evt?.progress) || 0)),
          downloadedBytes: typeof evt?.downloadedBytes === 'number' ? evt.downloadedBytes : undefined,
          totalBytes: typeof evt?.totalBytes === 'number' ? evt.totalBytes : undefined,
        });
      });

      onProgress?.({ status: 'downloading', progress: 0 });
      const res = await NativeAppUpdater.downloadAndInstall({ url });

      if (res?.busy) {
        return {
          success: true,
          method: 'NATIVE_UPDATER',
          busy: true,
          message: res.message || 'جاري تنزيل التحديث داخل التطبيق بالفعل...',
        };
      }

      if (res?.needsPermission) {
        onProgress?.({
          status: 'permission_required',
          progress: 100,
        });
        return {
          success: true,
          method: 'NATIVE_UPDATER',
          needsPermission: true,
          hasCachedApk: Boolean(res.hasCachedApk),
          message:
            res.message ||
            'تم تنزيل التحديث. يرجى السماح بتثبيت التطبيقات من هذا المصدر ثم الضغط على «متابعة التثبيت الآن».',
        };
      }

      onProgress?.({ status: 'installing', progress: 100 });
      return {
        success: Boolean(res?.installed !== false),
        method: 'NATIVE_UPDATER',
        hasCachedApk: Boolean(res?.hasCachedApk),
        message:
          res?.message ||
          'تم تنزيل التحديث وفتح مثبت النظام مباشرة لتثبيته فوق النسخة الحالية بأمان.',
      };
    } catch (nativeErr: any) {
      const errCode = nativeErr?.code || '';
      const errMsg = String(nativeErr?.message || '');
      if (errCode !== 'UNIMPLEMENTED' && !errMsg.toLowerCase().includes('not implemented')) {
        onProgress?.({
          status: 'error',
          progress: 0,
          errorMessage: errMsg || 'تعذر تنزيل التحديث داخل التطبيق.',
        });
        return {
          success: false,
          method: 'NATIVE_UPDATER',
          message: errMsg || 'تعذر تنزيل التحديث داخل التطبيق.',
        };
      }
      return {
        success: false,
        method: 'NATIVE_UPDATER',
        message: 'هذه النسخة من التطبيق لا تدعم التحديث الداخلي المباشر بعد. يرجى تثبيت الإصدار الأحدث لمرة واحدة.',
      };
    } finally {
      if (progressHandle) {
        await progressHandle.remove().catch(() => {});
      }
    }
  }

  // Strictly block opening external browsers or third-party download apps inside the Android APK.
  if (isCapNative) {
    return {
      success: false,
      method: 'NATIVE_UPDATER',
      message: 'تعذر بدء التحديث الداخلي. تأكد من اتصال الإنترنت ثم أعد المحاولة.',
    };
  }
  const androidBridge = win.Android || win.android || win.JSBridge || win.AndroidBridge;

  if (androidBridge) {
    try {
      if (typeof androidBridge.installApk === 'function') {
        androidBridge.installApk(url);
        return {
          success: true,
          method: 'ANDROID_BRIDGE',
          message: 'تم إرسال أمر تثبيت التحديث عبر واجهة الأندرويد بنجاح.',
        };
      }
      if (typeof androidBridge.installPackage === 'function') {
        androidBridge.installPackage(url);
        return {
          success: true,
          method: 'ANDROID_BRIDGE',
          message: 'تم إرسال أمر تثبيت الحزمة عبر واجهة الأندرويد بنجاح.',
        };
      }
      if (typeof androidBridge.updateApp === 'function') {
        androidBridge.updateApp(url);
        return {
          success: true,
          method: 'ANDROID_BRIDGE',
          message: 'تم إرسال أمر تحديث التطبيق عبر واجهة الأندرويد بنجاح.',
        };
      }
      if (typeof androidBridge.openApkFile === 'function') {
        androidBridge.openApkFile(cleanFileName);
        return {
          success: true,
          method: 'ANDROID_BRIDGE',
          message: 'تم فتح ملف الـ APK لتثبيت التحديث مباشرة فوق النسخة الحالية.',
        };
      }
    } catch (bridgeErr) {
      console.warn('[UpdateService] AndroidBridge install call failed:', bridgeErr);
    }
  }

  if (isCapNative) {
    const capPlugins = win.Capacitor?.Plugins || {};
    const appInstallerPlugin = capPlugins.AppUpdate || capPlugins.FileOpener || capPlugins.AppInstaller;
    if (appInstallerPlugin) {
      try {
        if (typeof appInstallerPlugin.installApk === 'function') {
          await appInstallerPlugin.installApk({ filePath: url });
          return {
            success: true,
            method: 'CAPACITOR_APP',
            message: 'تم بدء تثبيت التحديث عبر نظام التثبيت المباشر بنجاح.',
          };
        }
        if (typeof appInstallerPlugin.open === 'function') {
          await appInstallerPlugin.open({
            filePath: url,
            contentType: 'application/vnd.android.package-archive',
          });
          return {
            success: true,
            method: 'CAPACITOR_APP',
            message: 'تم تشغيل مثبت الحزم لتحديث التطبيق بنجاح.',
          };
        }
      } catch (capErr) {
        console.warn('[UpdateService] Capacitor installer plugin error:', capErr);
      }
    }

    try {
      let localUri = url;
      if (url.startsWith('http://') || url.startsWith('https://')) {
        try {
          const checkFile = await Filesystem.getUri({
            path: cleanFileName,
            directory: Directory.Cache,
          }).catch(() => null);

          if (checkFile?.uri) {
            localUri = checkFile.uri;
          }
        } catch {}
      }

      const appLauncher = capPlugins.AppLauncher;
      if (appLauncher && typeof appLauncher.openUrl === 'function') {
        const canOpen = await appLauncher.canOpenUrl({ url: localUri }).catch(() => ({ value: true }));
        if (canOpen?.value !== false) {
          await appLauncher.openUrl({ url: localUri });
          return {
            success: true,
            method: 'CAPACITOR_APP',
            message: 'تم إطلاق مثبت الحزم لتحديث التطبيق فوق النسخة الحالية.',
          };
        }
      }
    } catch (fsErr) {
      console.warn('[UpdateService] Capacitor Filesystem / AppLauncher install error:', fsErr);
    }
  }

  try {
    downloadDirectAPK(url);
    return {
      success: true,
      method: 'DIRECT_BROWSER',
      message: 'جاري تنزيل ملف التحديث وسيتم تشغيل مثبت الحزم للتثبيت فوق النسخة الحالية مع الحفاظ على كافة البيانات.',
    };
  } catch (err: any) {
    return {
      success: false,
      method: 'FALLBACK',
      message: `تعذر بدء التثبيت التلقائي: ${err?.message || 'خطأ غير معروف'}`,
    };
  }
}
