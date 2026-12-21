import ExpoModulesCore
import UserNotifications

public class SubcycleRemindersModule: Module {
  public func definition() -> ModuleDefinition {
    Name("SubcycleReminders")

    Events("reminderAction")

    OnCreate {
      let center = UNUserNotificationCenter.current()
      center.delegate = ReminderReceiver.shared
      ReminderReceiver.shared.onReminderAction = { payload in
        self.sendEvent("reminderAction", payload)
      }
      center.getDeliveredNotifications { notifications in
        LocalLog.append(
          category: "ios.notification",
          event: "delivered-snapshot",
          payload: ["count": notifications.count]
        )
      }
      ReminderScheduler.registerNotificationCategory()
    }

    AsyncFunction("appendDebugLog") { (line: String) in
      LocalLog.appendLine(line)
    }

    AsyncFunction("getBackupDirectoryUri") { () throws -> String in
      try AppStorage.backupsDirectory().absoluteString
    }

    AsyncFunction("getBatteryOptimizationStatus") {
      return [
        "ignored": true
      ]
    }

    AsyncFunction("openBatteryOptimizationSettings") {
    }

    AsyncFunction("replaceSchedules") { (pills: [PillSchedule], periods: [MenstruationSchedule]) async throws -> Bool in
      try await ReminderScheduler.replaceSchedules(pills, periods)
    }
  }
}
