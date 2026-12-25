import { AppState } from "react-native";

import { addDatabaseChangeListener } from "expo-sqlite";

import { parseISO } from "date-fns";

import {
  getEvents,
  markPillForDate,
} from "@/db/repositories/events-repository";
import { getPartnerInsights } from "@/db/repositories/partner-insights-repository";
import { getMenstruationPredictions } from "@/domain/cycle-predictions";
import { logError } from "@/logging/logger";
import { buildMenstruationSchedules } from "@/notifications/build-menstruation-schedules";
import {
  buildPartnerSchedules,
  notificationLimit,
} from "@/notifications/build-partner-schedules";
import { useSettingsStore } from "@/stores/settings-store";
import type { Settings } from "@/types/settings";

import NativeReminders from "@modules/subcycle-reminders";

// Keep native replacements ordered even if the app lifecycle restarts.
let synchronization = Promise.resolve();
let waitingForPermission = false;

function partnerTimes(settings: Settings) {
  return settings.partnerMode && settings.partnerNotificationsEnabled
    ? settings.partnerNotificationTimes
    : [];
}

function buildCycleSchedules(settings: Settings, pillCount: number) {
  const rules =
    settings.menstruationNotificationsEnabled && settings.predictionsEnabled
      ? settings.menstruationNotifications
      : [];
  const times = partnerTimes(settings);
  if (!rules.length && !times.length) return [];

  const events = getEvents();
  const predictions = getMenstruationPredictions(
    events,
    settings.predictionsEnabled,
  );
  const schedules = buildMenstruationSchedules(rules, predictions);
  if (!times.length) return schedules;

  // iOS takes the first remaining slots after pills. Give each kind half,
  // letting either use any slots the other doesn't need.
  const slots = Math.max(0, notificationLimit - pillCount);
  schedules.splice(
    Math.ceil(slots / 2),
    0,
    ...buildPartnerSchedules(
      times,
      [...events, ...predictions],
      getPartnerInsights(),
    ),
  );
  return schedules;
}

async function syncSchedules(): Promise<void> {
  try {
    const { settings } = useSettingsStore.getState();
    const pillSchedules = settings.pillNotificationsEnabled
      ? [...settings.pillNotificationTimes].sort().map((time, index) => {
          const [hour, minute] = time.split(":").map(Number);
          return { id: `pill-${index}`, hour, minute };
        })
      : [];
    const cycleSchedules = buildCycleSchedules(settings, pillSchedules.length);
    waitingForPermission = !(await NativeReminders.replaceSchedules(
      pillSchedules,
      cycleSchedules,
    ));
  } catch (error) {
    logError("notification.lifecycle", "replace-schedules-failed", error);
  }
}

export function startNotificationLifecycle(): () => void {
  let active = true;
  let queued = false;
  const synchronize = () => {
    if (queued) return;
    queued = true;
    synchronization = synchronization.then(async () => {
      queued = false;
      if (active) await syncSchedules();
    });
  };
  synchronize();
  let pending: ReturnType<typeof setTimeout> | undefined;
  const requestSync = () => {
    clearTimeout(pending);
    pending = setTimeout(() => {
      pending = undefined;
      synchronize();
    }, 0);
  };

  // Retry blocked reminders and replenish daily partner reminders.
  const appSubscription = AppState.addEventListener("change", (state) => {
    if (state !== "active") return;
    const { settings } = useSettingsStore.getState();
    if (waitingForPermission || partnerTimes(settings).length) requestSync();
  });
  const actionSubscription = NativeReminders.addListener(
    "reminderAction",
    (action) => {
      // Native writes use a separate connection. This write also refreshes live queries.
      if (action.type === "check-pill") {
        void markPillForDate(parseISO(action.date));
      }
    },
  );
  const databaseSubscription = addDatabaseChangeListener((change) => {
    if (
      change.tableName === "events" ||
      change.tableName === "partner_insights"
    )
      requestSync();
  });
  const unsubscribeSettings = useSettingsStore.subscribe((state, previous) => {
    const current = state.settings;
    const before = previous.settings;
    if (
      current.predictionsEnabled !== before.predictionsEnabled ||
      current.partnerMode !== before.partnerMode ||
      current.partnerNotificationsEnabled !==
        before.partnerNotificationsEnabled ||
      current.partnerNotificationTimes !== before.partnerNotificationTimes ||
      current.pillNotificationsEnabled !== before.pillNotificationsEnabled ||
      current.pillNotificationTimes !== before.pillNotificationTimes ||
      current.menstruationNotificationsEnabled !==
        before.menstruationNotificationsEnabled ||
      current.menstruationNotifications !== before.menstruationNotifications
    ) {
      requestSync();
    }
  });

  return () => {
    active = false;
    clearTimeout(pending);
    appSubscription.remove();
    actionSubscription.remove();
    databaseSubscription.remove();
    unsubscribeSettings();
  };
}
