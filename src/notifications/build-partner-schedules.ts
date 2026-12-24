import { addDays, format, parse } from "date-fns";

import { getDayInCycle, getVisibleCyclePeriods } from "@/domain/cycle";
import { getActivePartnerInsight } from "@/domain/partner-insight";
import { t } from "@/translation/use-translation";
import { type Event } from "@/types/event";
import { type PartnerInsight } from "@/types/partner-insight";

import type { CycleNotificationSchedule } from "@modules/subcycle-reminders";

// Refill up to the iOS pending notification limit on each app return.
export const notificationLimit = 64;

export function buildPartnerSchedules(
  times: string[],
  events: Event[],
  insights: PartnerInsight[],
  now = new Date(),
): CycleNotificationSchedule[] {
  const periods = getVisibleCyclePeriods(events);
  if (!periods.length || !times.length) return [];

  const sortedTimes = [...times].sort();
  const schedules: CycleNotificationSchedule[] = [];
  for (let offset = 0; offset <= notificationLimit; offset++) {
    const date = addDays(now, offset);
    const day = getDayInCycle(date, periods);
    if (day === null) continue;

    const title = getActivePartnerInsight(insights, day)?.name.trim();
    const label = t("reminders.partnerCycleDay", { day });
    const key = format(date, "yyyy-MM-dd");
    for (const [index, time] of sortedTimes.entries()) {
      if (offset === 0 && parse(time, "HH:mm", now) <= now) continue;
      const [hour, minute] = time.split(":").map(Number);
      schedules.push({
        id: `partner-${index}-${key}`,
        date: key,
        hour,
        minute,
        daysBefore: 0,
        customMessage: title ? `${label} · ${title}` : label,
      });
      if (schedules.length === notificationLimit) return schedules;
    }
  }
  return schedules;
}
