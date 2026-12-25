import { useEffectEvent, useLayoutEffect, useState } from "react";
import { AppState } from "react-native";

import { addDatabaseChangeListener } from "expo-sqlite";

export function useLiveRows<T>(
  tableName: string,
  query: () => T[],
  date?: Date,
) {
  const [data, setData] = useState<T[]>([]);
  const [error, setError] = useState<Error>();
  const read = useEffectEvent(() => {
    try {
      setData(query());
      setError(undefined);
    } catch (error) {
      setError(error as Error);
    }
  });

  useLayoutEffect(() => {
    let frame: number | undefined;
    const refresh = () => {
      if (frame !== undefined) return;
      frame = requestAnimationFrame(() => {
        frame = undefined;
        read();
      });
    };
    const database = addDatabaseChangeListener((change) => {
      if (change.tableName === tableName) refresh();
    });
    const app = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    // Read the selected day before paint so its saved flags don't flash empty.
    // oxlint-disable-next-line react/set-state-in-effect
    if (date) read();
    else refresh();
    return () => {
      database.remove();
      app.remove();
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [tableName, date]);

  return { data, error };
}
