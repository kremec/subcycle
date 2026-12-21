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

    AsyncFunction("getPermissionsStatus") { () async -> [String: Bool] in
      await self.permissionStatusPayload()
    }

    AsyncFunction("requestPermissions") { () async throws -> [String: Bool] in
      try await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])
      return await self.permissionStatusPayload()
    }

    AsyncFunction("getExactAlarmStatus") {
      return [
        "available": NSNull()
      ]
    }

    AsyncFunction("openExactAlarmSettings") {
    }

    AsyncFunction("getBatteryOptimizationStatus") {
      return [
        "ignored": true
      ]
    }

    AsyncFunction("openBatteryOptimizationSettings") {
    }

    AsyncFunction("replacePillSchedules") { (schedules: [PillSchedule], promise: Promise) in
      ReminderScheduler.replacePillSchedules(schedules, promise: promise)
    }

    AsyncFunction("replaceMenstruationSchedules") { (schedules: [MenstruationSchedule], promise: Promise) in
      ReminderScheduler.replaceMenstruationSchedules(schedules, promise: promise)
    }
  }

  private func permissionStatusPayload() async -> [String: Bool] {
    let settings = await UNUserNotificationCenter.current().notificationSettings()
    return [
      "granted": settings.authorizationStatus == .authorized || settings.authorizationStatus == .provisional,
      "timeSensitiveEnabled": settings.timeSensitiveSetting == .enabled
    ]
  }
}
