import { logError } from "@/logging/logger";

import NativeReminders from "@modules/subcycle-reminders";

export async function ensureReminderPermissions(): Promise<void> {
  try {
    await NativeReminders.requestPermissions?.();
    await NativeReminders.ensureExactAlarmPermission?.();
  } catch (error) {
    logError("notification.permissions", "ensure-failed", error);
  }
}
