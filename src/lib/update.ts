import { Linking, Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { startActivityAsync } from 'expo-intent-launcher';
import { buildFromTag, isNewer } from './updateMath';

const REPO = 'hyrum0-a11y/gpd-location';

/** Build number baked in by the GitHub Actions build (0 for local/dev builds). */
export const BUILD_NUMBER = Number(process.env.EXPO_PUBLIC_BUILD_NUMBER ?? 0) || 0;

export type Update = { build: number; apkUrl: string; pageUrl: string };

export type UpdateCheck =
  | { kind: 'current'; latest: number }
  | { kind: 'available'; update: Update }
  | { kind: 'error' };

/** Ask GitHub for the newest release. Needs the repo to be public. */
export async function checkForUpdate(): Promise<UpdateCheck> {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return { kind: 'error' };
    const rel = (await res.json()) as {
      tag_name: string;
      html_url: string;
      assets: { name: string; browser_download_url: string }[];
    };
    const build = buildFromTag(rel.tag_name);
    const apk = rel.assets.find((a) => a.name.endsWith('.apk'));
    if (!apk || !isNewer(build, BUILD_NUMBER)) return { kind: 'current', latest: build };
    return { kind: 'available', update: { build, apkUrl: apk.browser_download_url, pageUrl: rel.html_url } };
  } catch {
    return { kind: 'error' };
  }
}

const FLAG_GRANT_READ_URI_PERMISSION = 1;

/**
 * Download the APK inside the app (Chrome tends to stall on APKs at 100%),
 * then hand it to Android's installer. The first time, Android asks you to
 * allow GPD Location to install apps. Falls back to the browser on failure.
 */
export async function installUpdate(u: Update, onProgress?: (fraction: number) => void): Promise<void> {
  if (Platform.OS !== 'android' || !FileSystem.cacheDirectory) {
    await Linking.openURL(u.apkUrl);
    return;
  }
  const dest = `${FileSystem.cacheDirectory}GpdLocation-${u.build}.apk`;
  try {
    await FileSystem.deleteAsync(dest, { idempotent: true });
    const task = FileSystem.createDownloadResumable(u.apkUrl, dest, {}, (p) => {
      if (p.totalBytesExpectedToWrite > 0) onProgress?.(p.totalBytesWritten / p.totalBytesExpectedToWrite);
    });
    const res = await task.downloadAsync();
    if (!res || res.status !== 200) throw new Error(`HTTP ${res?.status}`);
    const contentUri = await FileSystem.getContentUriAsync(res.uri);
    await startActivityAsync('android.intent.action.VIEW', {
      data: contentUri,
      type: 'application/vnd.android.package-archive',
      flags: FLAG_GRANT_READ_URI_PERMISSION,
    });
  } catch {
    await Linking.openURL(u.apkUrl);
  }
}
