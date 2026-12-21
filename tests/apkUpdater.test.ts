import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('1. Update prompt UI is strictly APK-only and has no duplicate buttons or web triggers', () => {
  const root = process.cwd();
  const bannerSrc = fs.readFileSync(path.join(root, 'src/components/UpdateNotificationBanner.tsx'), 'utf8');
  assert.ok(bannerSrc.includes('if (!isNativeAndroid) return null;'), 'Banner must return null on web/browser');
  assert.ok(!bannerSrc.includes('تنزيل نسخة Android (APK)'), 'Banner must not show redundant APK download link');
  assert.ok(!bannerSrc.includes('الإصدارات على GitHub'), 'Banner must not show external GitHub releases link');
  assert.ok(bannerSrc.includes('downloadProgress') || bannerSrc.includes('progressState'), 'Banner must render live internal progress');

  const appSrc = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');
  assert.ok(appSrc.includes('{isNativeAndroid && (\n          <UpdateNotificationBanner'), 'App must gate UpdateNotificationBanner on isNativeAndroid');
  assert.ok(appSrc.includes('if (!info.isNative) {\n          setHasPendingUpdate(false);\n          setShowUpdateBanner(false);'), 'Startup check must suppress update banner on web');
  assert.ok(!appSrc.includes('handleControllerChange = () => {\n      if (!refreshing && isMounted) {\n        refreshing = true;\n        setShowUpdateBanner(true);'), 'Service Worker controllerchange must not pop update banner on web');

  const sidebarSrc = fs.readFileSync(path.join(root, 'src/components/layout/AppSidebar.tsx'), 'utf8');
  assert.ok(sidebarSrc.includes('{isNativeAndroid && (\n                    <SidebarButton'), 'Sidebar update button must be APK-only');

  const settingsSrc = fs.readFileSync(path.join(root, 'src/features/settings/SettingsView.tsx'), 'utf8');
  assert.ok(settingsSrc.includes("tab.id === 'system' && isNativeApp && hasPendingUpdate"), 'Settings update dot must be APK-only');
  assert.ok(settingsSrc.includes('{isNativeApp ? ('), 'Settings update button must be APK-only');
});

test('2. NativeAppUpdaterPlugin is registered, enforces HTTPS allowlist, verifies APK header, and uses FileProvider', () => {
  const root = process.cwd();
  const pluginPath = path.join(root, 'android/app/src/main/java/app/azamfahd/account20/twa/NativeAppUpdaterPlugin.java');
  assert.ok(fs.existsSync(pluginPath), 'NativeAppUpdaterPlugin.java must exist');

  const pluginSrc = fs.readFileSync(pluginPath, 'utf8');
  assert.ok(pluginSrc.includes('@CapacitorPlugin(name = "NativeAppUpdater")'), 'Plugin name must match JS registerPlugin');
  assert.ok(pluginSrc.includes('isAllowedHttpsUrl'), 'Plugin must enforce HTTPS allowlist');
  assert.ok(pluginSrc.includes('github.com') && pluginSrc.includes('githubusercontent.com'), 'Allowlist must include GitHub release hosts');
  assert.ok(pluginSrc.includes('0x50') && pluginSrc.includes('0x4B'), 'Plugin must verify APK ZIP magic bytes');
  assert.ok(pluginSrc.includes('canRequestPackageInstalls'), 'Plugin must check Android 8+ install permission');
  assert.ok(pluginSrc.includes('FileProvider.getUriForFile'), 'Plugin must launch installer via FileProvider');
  assert.ok(pluginSrc.includes('notifyListeners("downloadProgress"'), 'Plugin must emit live downloadProgress events');

  const mainActivitySrc = fs.readFileSync(
    path.join(root, 'android/app/src/main/java/app/azamfahd/account20/twa/MainActivity.java'),
    'utf8'
  );
  assert.ok(mainActivitySrc.includes('registerPlugin(NativeAppUpdaterPlugin.class);'), 'MainActivity must register NativeAppUpdaterPlugin');

  const updateServiceSrc = fs.readFileSync(path.join(root, 'src/services/updateService.ts'), 'utf8');
  assert.ok(updateServiceSrc.includes("registerPlugin<NativeAppUpdaterPlugin>('NativeAppUpdater')"), 'updateService must register NativeAppUpdater');
  assert.ok(updateServiceSrc.includes('NativeAppUpdater.downloadAndInstall'), 'updateService must invoke downloadAndInstall');
});

test('3. In-app updater strips all links/repository text, blocks external redirects in APK, and supports background progress + auto-resume install', async () => {
  const root = process.cwd();
  const { sanitizeReleaseNotesForUser, DEFAULT_CLEAN_UPDATE_MESSAGE } = await import('../src/services/updateService');

  const dirtyBody = [
    '## تحديث Android موقّع بمفتاح latest-v2',
    'تحسين سرعة نقطة البيع والطباعة',
    'رابط التنزيل: https://github.com/azamfahd/account20/releases/download/latest-v2/app-release.apk',
    'راجع [المستودع](https://github.com/azamfahd/account20)',
    'الإصدار: v1.0.99 (versionCode: 99)',
    'رقم البناء: 99',
  ].join('\n');

  const cleaned = sanitizeReleaseNotesForUser(dirtyBody);
  assert.ok(!/https?:\/\//i.test(cleaned), 'Cleaned notes must not contain http(s) URLs');
  assert.ok(!/github|latest-v2|versionCode|رابط/i.test(cleaned), 'Cleaned notes must not mention GitHub, tags, or download links');
  assert.ok(cleaned.includes('تحسين سرعة نقطة البيع والطباعة'), 'Cleaned notes must preserve safe user-facing improvements');

  assert.equal(
    sanitizeReleaseNotesForUser('https://github.com/azamfahd/account20/releases/download/latest-v2/app-release.apk'),
    DEFAULT_CLEAN_UPDATE_MESSAGE,
    'URL-only body must fall back to clean Arabic default message'
  );

  const bannerSrc = fs.readFileSync(path.join(root, 'src/components/UpdateNotificationBanner.tsx'), 'utf8');
  assert.ok(bannerSrc.includes('sanitizeReleaseNotesForUser'), 'Banner must sanitize release notes before displaying');
  assert.ok(bannerSrc.includes('app-update-progress-pill'), 'Banner must support minimized background progress pill');

  const updateServiceSrc = fs.readFileSync(path.join(root, 'src/services/updateService.ts'), 'utf8');
  assert.ok(
    updateServiceSrc.includes('if (isCapNative) {') &&
      updateServiceSrc.includes("method: 'NATIVE_UPDATER'"),
    'updateService must strictly block external redirects inside native Android APK'
  );

  const pluginSrc = fs.readFileSync(
    path.join(root, 'android/app/src/main/java/app/azamfahd/account20/twa/NativeAppUpdaterPlugin.java'),
    'utf8'
  );
  assert.ok(pluginSrc.includes('pendingInstallAfterPermission'), 'Plugin must remember pending install after unknown-sources prompt');
  assert.ok(pluginSrc.includes('protected void handleOnResume()'), 'Plugin must auto-launch installer when returning with permission granted');

  const workflowSrc = fs.readFileSync(path.join(root, '.github/workflows/build-apk.yml'), 'utf8');
  const bodySection = workflowSrc.slice(workflowSrc.indexOf('body: |'));
  assert.ok(!bodySection.includes('https://github.com'), 'Release body template must not include raw GitHub URLs');
});
