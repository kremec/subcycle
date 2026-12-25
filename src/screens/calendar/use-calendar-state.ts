import { useState } from "react";

import { isSameMonth, startOfMonth } from "date-fns";

import { useEventsQuery } from "@/db/repositories/events-repository";
import { getDayInCycle, getVisibleCyclePeriods } from "@/domain/cycle";
import { getAllPredictions } from "@/domain/cycle-predictions";
import { useSettingsStore } from "@/stores/settings-store";

export const useCalendarState = () => {
  const { data: events } = useEventsQuery();
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [visibleMonth, setVisibleMonth] = useState(() =>
    startOfMonth(new Date()),
  );
  const predictionsEnabled = useSettingsStore(
    (state) => state.settings.predictionsEnabled,
  );
  const allEvents = getAllPredictions(events, predictionsEnabled, visibleMonth);
  const visiblePeriods = getVisibleCyclePeriods(allEvents);
  const selectedPeriods =
    !predictionsEnabled || isSameMonth(selectedDate, visibleMonth)
      ? visiblePeriods
      : getVisibleCyclePeriods(getAllPredictions(events, true, selectedDate));

  return {
    events,
    selectedDate,
    setSelectedDate,
    visibleMonth,
    setVisibleMonth,
    allEvents,
    visiblePeriods,
    selectedDayInCycle: getDayInCycle(selectedDate, selectedPeriods),
  };
};

export type CalendarState = ReturnType<typeof useCalendarState>;
