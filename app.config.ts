/// <reference types="node" />

import { locales, withReminderStrings } from "./plugins/localization.js";

const IS_DEV = process.env.APP_VARIANT === "development";
const appId = IS_DEV ? "com.subbyte.subcycle.dev" : "com.subbyte.subcycle";
const projectId = "48d6445a-942c-474d-be16-5d46d6f25603";

export default {
  name: IS_DEV ? "subcycle (DEV)" : "subcycle",
  slug: "subcycle",
  version: "6.3.2",
  runtimeVersion: {
    policy: "fingerprint",
  },
  updates: {
    url: `https://u.expo.dev/${projectId}`,
  },
  orientation: "portrait",
  icon: "./assets/icon.png",
  scheme: "subcycle",
  userInterfaceStyle: "automatic",
  locales,
  ios: {
    bundleIdentifier: appId,
    entitlements: {
      "com.apple.developer.usernotifications.time-sensitive": true,
    },
    infoPlist: {
      NSUserNotificationUsageDescription:
        "subcycle uses notifications for pill reminders, period reminders and partner insight reminders.",
    },
  },
  android: {
    package: appId,
    predictiveBackGestureEnabled: false,
    permissions: [
      "android.permission.POST_NOTIFICATIONS",
      "android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS",
      "android.permission.RECEIVE_BOOT_COMPLETED",
      "android.permission.SCHEDULE_EXACT_ALARM",
      "android.permission.USE_EXACT_ALARM",
    ],
  },
  plugins: [
    "expo-router",
    "expo-sharing",
    ["expo-localization", { supportedLocales: Object.keys(locales) }],
    withReminderStrings,
    [
      "./plugins/notification-content-ios",
      {
        targetName: "ReminderNotificationContent",
        bundleIdentifier: `${appId}.reminder-notification-content`,
        displayName: "Subcycle",
        category: "SUBCYCLE_PERIOD_REMINDER",
      },
    ],
    "expo-sqlite",
    [
      "expo-build-properties",
      {
        android: {
          usePrecompiledHeaders: true,
        },
      },
    ],
    [
      "expo-splash-screen",
      {
        backgroundColor: "#208AEF",
        image: "./assets/splash-icon.png",
        imageWidth: 76,
      },
    ],
    [
      "expo-dev-client",
      {
        addGeneratedScheme: IS_DEV,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    eas: {
      projectId,
    },
  },
};
