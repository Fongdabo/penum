/*
 * PENUM for Android. Each launcher icon (PENUM PM, PENUM MEP, PENUM BIM) is one of the small activities below.
 * It opens its program, a page of https://fongdabo.github.io/penum/, full screen in Chrome (a Trusted Web
 * Activity), in its own task so the three programs sit side by side in Recents like separate apps.
 * The address each one opens is the DEFAULT_URL in AndroidManifest.xml.
 *
 * Based on the Bubblewrap template, Copyright 2020 Google Inc., Apache License 2.0.
 */
package io.github.fongdabo.penum;

import android.content.pm.ActivityInfo;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;

import com.google.androidbrowserhelper.trusted.LauncherActivityMetadata;
import com.google.androidbrowserhelper.trusted.SessionStore;
import com.google.androidbrowserhelper.trusted.SharedPreferencesTokenStore;
import com.google.androidbrowserhelper.trusted.TwaLauncher;

public class LauncherActivity extends com.google.androidbrowserhelper.trusted.LauncherActivity {
    private static final String CHROME = "com.android.chrome";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Setting an orientation crashes the app on Android 8.0 and below (transparent background), so only
        // newer versions get one; Chrome still follows the page. See GoogleChromeLabs/bubblewrap#496.
        if (Build.VERSION.SDK_INT > Build.VERSION_CODES.O) {
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        }
    }

    /*
     * The work PENUM keeps on a device (projects, the licence code, the company sign-in) lives in the browser that
     * ran the site, and people here have been running the programs in Chrome. So the app opens in Chrome whenever
     * Chrome is on the device, even when another browser is the default, and finds that work where it already is.
     * Without Chrome it takes the default browser, as any Trusted Web Activity does.
     */
    @Override
    protected TwaLauncher createTwaLauncher() {
        LauncherActivityMetadata metadata = getMetadata();
        if (metadata != null && metadata.launchingBrowser == null && chromeReady()) {
            return new TwaLauncher(this, CHROME, SessionStore.makeSessionId(getTaskId()),
                    new SharedPreferencesTokenStore(this), null);
        }
        return super.createTwaLauncher();
    }

    private boolean chromeReady() {
        try {
            ApplicationInfo info = getPackageManager().getApplicationInfo(CHROME, 0);
            return info.enabled;
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }
}
