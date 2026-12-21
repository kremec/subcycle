import { Platform } from "react-native";

import { logError, logInfo } from "@/logging/logger";

import NativeReminders from "@modules/subcycle-reminders";

let pending: Promise<boolean> | undefined;

export function ensureReminderPermissions(): Promise<boolean> {
  if (Platform.OS !== "ios") return requestPermissions();

  // Settings and schedule replacement can request access at the same time.
  pending ??= requestPermissions().finally(() => {
    pending = undefined;
  });
  return pending;
}

async function requestPermissions(): Promise<boolean> {
  try {
    let permissions = await NativeReminders.getPermissionsStatus();

    if (!permissions.granted) {
      logInfo("notification.permissions", "request-start");
      permissions = await NativeReminders.requestPermissions();
      if (Platform.OS === "android") {
        await new Promise((resolve) => {
          setTimeout(resolve, 400);
        });
        permissions = await NativeReminders.getPermissionsStatus();
      }
      logInfo("notification.permissions", "request-complete", {
        granted: permissions.granted,
        timeSensitiveEnabled: permissions.timeSensitiveEnabled ?? null,
      });
    }

    if (Platform.OS !== "android") return permissions.granted;
    const exactAlarmStatus = await NativeReminders.getExactAlarmStatus();

    if (exactAlarmStatus.available === false) {
      logInfo("notification.permissions", "exact-alarm-settings-open");
      await NativeReminders.openExactAlarmSettings();
    }
    return permissions.granted;
  } catch (error) {
    logError("notification.permissions", "ensure-failed", error);
    return false;
  }
}
