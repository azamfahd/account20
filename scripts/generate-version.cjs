/**
 * Script: generate-version.cjs
 * Generates and updates public/version.json and syncs versionCode in android/app/build.gradle
 * Designed for automatic GitHub Actions cloud builds and local builds.
 */

const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const versionJsonPath = path.join(rootDir, 'public', 'version.json');
const buildGradlePath = path.join(rootDir, 'android', 'app', 'build.gradle');
const packageJsonPath = path.join(rootDir, 'package.json');

// Read package.json. A placeholder version is replaced by an automatically
// increasing build version in GitHub Actions.
let packageVersion = null;
try {
  if (fs.existsSync(packageJsonPath)) {
    const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
    if (pkg.version && pkg.version !== '0.0.0') {
      packageVersion = pkg.version;
    }
  }
} catch (err) {
  console.warn('Could not read package.json version:', err.message);
}

// Read the last version metadata for local builds and monotonic version naming.
const githubRunNumber = Number.parseInt(process.env.GITHUB_RUN_NUMBER || '', 10);
let currentVersionCode = 4;
let currentVersion = packageVersion || '1.0.5';
if (fs.existsSync(versionJsonPath)) {
  try {
    const currentData = JSON.parse(fs.readFileSync(versionJsonPath, 'utf8'));
    if (currentData.versionCode) {
      currentVersionCode = currentData.versionCode;
    }
    if (currentData.version) {
      currentVersion = currentData.version;
    }
  } catch (e) {}
}
let appVersion;
let finalVersionCode;
if (Number.isInteger(githubRunNumber) && githubRunNumber > 0) {
  const baseVersion = (packageVersion || '1.0.5').match(/^(\d+)\.(\d+)\.(\d+)/);
  const major = baseVersion ? Number(baseVersion[1]) : 1;
  const minor = baseVersion ? Number(baseVersion[2]) + 1 : 1;
  appVersion = `${major}.${minor}.${githubRunNumber}`;
  // Reserve a high, monotonic range so every workflow run exceeds existing APK versionCodes.
  finalVersionCode = 100000 + githubRunNumber;
} else {
  const baseVersion = (currentVersion || '1.0.5').match(/^(\d+)\.(\d+)\.(\d+)/);
  appVersion = packageVersion || (baseVersion
    ? `${baseVersion[1]}.${baseVersion[2]}.${Number(baseVersion[3]) + 1}`
    : '1.0.6');
  finalVersionCode = Math.max(1, Number(currentVersionCode) + 1);
}

if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `version_name=${appVersion}\nversion_code=${finalVersionCode}\n`);
}

// Determine update URL (prefer VITE_APK_DOWNLOAD_URL -> GitHub repo URL -> fallback)
const githubRepo = 'azamfahd/account20';
const envUrl = process.env.VITE_APK_DOWNLOAD_URL;
const apkDownloadUrl = (envUrl && envUrl.includes('github.com/azamfahd/account20') && envUrl.endsWith('.apk'))
  ? envUrl
  : `https://github.com/${githubRepo}/releases/download/latest-v2/app-release.apk`;

const todayIso = new Date().toISOString().split('T')[0];

const versionMetadata = {
  version: appVersion,
  versionCode: finalVersionCode,
  buildNumber: finalVersionCode,
  releaseDate: todayIso,
  appName: 'النظام المحاسبي الذكي',
  updateUrl: apkDownloadUrl,
  minSupportedVersion: '1.0.0',
  releaseNotes: process.env.RELEASE_NOTES || 'تحديث تلقائي جديد للنظام المحاسبي: تحسينات الأداء، دعم التحديثات المزدوجة، والاحتفاظ الكامل بالبيانات.',
  features: [
    'بناء سحابي أوتوماتيكي ومجاني لحزم الـ APK عبر GitHub Actions',
    'نظام تحديث داخلي مزدوج (OTA للواجهات + تحديث مباشر لحزمة APK)',
    'تحديثات المفتاح نفسه تحافظ على بيانات التطبيق؛ الانتقال من شهادة مختلفة يتطلب نسخة احتياطية',
    'رابط تحميل مباشر ومستقر من GitHub Releases'
  ]
};

// Ensure public directory exists
const publicDir = path.join(rootDir, 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// Write public/version.json
fs.writeFileSync(versionJsonPath, JSON.stringify(versionMetadata, null, 2), 'utf8');
console.log(`[Version Generator] Successfully generated ${versionJsonPath}`);
console.log(`- Version: ${versionMetadata.version}`);
console.log(`- VersionCode: ${versionMetadata.versionCode}`);
console.log(`- Update URL: ${versionMetadata.updateUrl}`);

// Sync with android/app/build.gradle if it exists
if (fs.existsSync(buildGradlePath)) {
  try {
    let gradleContent = fs.readFileSync(buildGradlePath, 'utf8');
    
    // Replace versionCode
    gradleContent = gradleContent.replace(/versionCode\s+\d+/, `versionCode ${finalVersionCode}`);
    
    // Replace versionName
    gradleContent = gradleContent.replace(/versionName\s+["'][^"']+["']/, `versionName "${appVersion}"`);
    
    fs.writeFileSync(buildGradlePath, gradleContent, 'utf8');
    console.log(`[Version Generator] Synced android/app/build.gradle with versionCode ${finalVersionCode} and versionName "${appVersion}"`);
  } catch (err) {
    console.warn(`[Version Generator] Could not update build.gradle: ${err.message}`);
  }
}
