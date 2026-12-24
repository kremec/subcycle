import { type Settings } from "@/types/settings";

export function migrateSettings(saved: unknown, version: number) {
  const state = saved as {
    settings: Settings & { predictionTimespan?: number };
  };

  if (version < 1) {
    const { settings } = state;
    const time = (value: string | { hour: number; minute: number }) =>
      typeof value === "string"
        ? value
        : `${String(value.hour).padStart(2, "0")}:${String(value.minute).padStart(2, "0")}`;

    settings.pillNotificationTimes =
      settings.pillNotificationTimes?.map(time) ?? [];

    for (const rule of settings.menstruationNotifications ?? []) {
      rule.notificationTime = time(rule.notificationTime);
    }
  }

  if (version < 2) {
    const { settings } = state;
    settings.onboarded = true;
    settings.predictionsEnabled = (settings.predictionTimespan ?? 0) > 0;
    delete settings.predictionTimespan;
  }

  if (
    version < 3 &&
    (state.settings.menstruationNotifications?.length ?? 0) > 0
  ) {
    state.settings.predictionsEnabled = true;
  }

  if (version < 4) {
    state.settings.partnerNotificationsEnabled = false;
    state.settings.partnerNotificationTimes = [];
  }

  return state;
}
