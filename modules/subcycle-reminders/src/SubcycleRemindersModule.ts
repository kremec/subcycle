import { NativeModule, requireNativeModule } from "expo";

import type {
  BatteryOptimizationStatus,
  MenstruationNotificationSchedule,
  PillNotificationSchedule,
  SubcycleRemindersModuleEvents,
} from "./SubcycleReminders.types";

declare class SubcycleRemindersModule extends NativeModule<SubcycleRemindersModuleEvents> {
  appendDebugLog(line: string): Promise<void>;
  getBackupDirectoryUri(): Promise<string>;
  requestPermissions?(): Promise<void>;
  ensureExactAlarmPermission?(): Promise<void>;
  getBatteryOptimizationStatus(): Promise<BatteryOptimizationStatus>;
  openBatteryOptimizationSettings(): Promise<void>;
  /** False when notification permission blocked scheduling. */
  replaceSchedules(
    pills: PillNotificationSchedule[],
    periods: MenstruationNotificationSchedule[],
  ): Promise<boolean>;
}

// This call loads the native module object from the JSI.
export default requireNativeModule<SubcycleRemindersModule>(
  "SubcycleReminders",
);
