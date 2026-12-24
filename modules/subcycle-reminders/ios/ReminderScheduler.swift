import ExpoModulesCore
import UserNotifications

struct PillSchedule: Record {
  @Field var id: String
  @Field var hour: Int
  @Field var minute: Int
}

struct MenstruationSchedule: Record {
  @Field var id: String
  @Field var date: String
  @Field var hour: Int
  @Field var minute: Int
  @Field var daysBefore: Int
  @Field var customMessage: String?
}

enum ReminderScheduler {
  private static let pillSchedulesKey = "subcycle.pillSchedules"
  private static let menstruationSchedulesKey = "subcycle.menstruationSchedules"
  private static let pillCategoryIdentifier = "SUBCYCLE_PILL_REMINDER"
  private static let periodCategoryIdentifier = "SUBCYCLE_PERIOD_REMINDER"
  static let pillActionIdentifier = "CHECK_PILL_ACTION"

  static func registerNotificationCategory() {
    let center = UNUserNotificationCenter.current()
    let action = UNNotificationAction(
      identifier: pillActionIdentifier,
      title: NSLocalizedString("subcycle_check_pill", comment: "Pill reminder action"),
      options: []
    )
    let category = UNNotificationCategory(
      identifier: pillCategoryIdentifier,
      actions: [action],
      intentIdentifiers: [],
      options: []
    )
    let periodCategory = UNNotificationCategory(
      identifier: periodCategoryIdentifier,
      actions: [],
      intentIdentifiers: [],
      options: []
    )
    center.setNotificationCategories([category, periodCategory])
  }

  static func replaceSchedules(_ pills: [PillSchedule], _ periods: [MenstruationSchedule]) async throws -> Bool {
    let center = UNUserNotificationCenter.current()
    let defaults = UserDefaults.standard
    let previous = [pillSchedulesKey, menstruationSchedulesKey].flatMap {
      defaults.stringArray(forKey: $0) ?? []
    }
    let hasReminders = !pills.isEmpty || !periods.isEmpty
    if hasReminders {
      let settings = await center.notificationSettings()
      let granted: Bool
      if settings.authorizationStatus == .notDetermined {
        granted = try await center.requestAuthorization(options: [.alert, .sound])
      } else {
        granted = settings.authorizationStatus == .authorized || settings.authorizationStatus == .provisional
      }
      if !granted {
        center.removePendingNotificationRequests(withIdentifiers: previous)
        return false
      }
    }

    // Reserve the available notification slots for repeating pills first.
    let pillRequests = pills.prefix(64).map(pillRequest)
    let periodRequests = periods.prefix(64 - pillRequests.count).compactMap(periodRequest)
    let requests = pillRequests + periodRequests
    let identifiers = Set(requests.map(\.identifier))
    center.removePendingNotificationRequests(withIdentifiers: previous.filter { !identifiers.contains($0) })
    defaults.set(pillRequests.map(\.identifier), forKey: pillSchedulesKey)
    defaults.set(periodRequests.map(\.identifier), forKey: menstruationSchedulesKey)
    LocalLog.append(
      category: "ios.scheduler",
      event: "replace-schedules",
      payload: ["pills": pillRequests.count, "periods": periodRequests.count]
    )
    var firstError: Error?
    for request in requests {
      do {
        try await center.add(request)
      } catch {
        if firstError == nil { firstError = error }
      }
    }
    if let firstError { throw firstError }
    return true
  }

  private static func pillRequest(_ schedule: PillSchedule) -> UNNotificationRequest {
    var components = DateComponents()
    components.hour = schedule.hour
    components.minute = schedule.minute

    let content = UNMutableNotificationContent()
    content.title = "subcycle"
    content.body = NSLocalizedString("subcycle_pill_body", comment: "Pill reminder body")
    content.categoryIdentifier = pillCategoryIdentifier
    content.sound = .default
    content.interruptionLevel = .timeSensitive
    content.relevanceScore = 1

    return UNNotificationRequest(
      identifier: schedule.id,
      content: content,
      trigger: UNCalendarNotificationTrigger(dateMatching: components, repeats: true)
    )
  }

  private static func periodRequest(_ schedule: MenstruationSchedule) -> UNNotificationRequest? {
    let date = schedule.date.split(separator: "-").compactMap { Int($0) }
    // Noon avoids midnight DST gaps; calendar-free triggers follow the local time zone.
    guard date.count == 3,
      let day = Calendar(identifier: .gregorian).date(
        from: DateComponents(year: date[0], month: date[1], day: date[2], hour: 12))
    else { return nil }
    var triggerComponents = Calendar.current.dateComponents([.era, .year, .month, .day], from: day)
    triggerComponents.hour = schedule.hour
    triggerComponents.minute = schedule.minute

    let daysBefore = schedule.daysBefore
    let message = schedule.customMessage ?? (daysBefore == 0
      ? NSLocalizedString("Menstruation coming today.", tableName: "SubcycleReminders", comment: "Menstruation reminder for today")
      : String.localizedStringWithFormat(
        NSLocalizedString("Menstruation coming in %ld days.", tableName: "SubcycleReminders", comment: "Menstruation reminder in days"),
        daysBefore
      ))

    let content = UNMutableNotificationContent()
    content.title = "subcycle"
    content.body = message
    content.sound = .default
    if schedule.customMessage != nil {
      content.categoryIdentifier = periodCategoryIdentifier
      // iOS can shorten the body before passing it to the expanded view.
      content.userInfo = ["message": message]
    }

    return UNNotificationRequest(
      identifier: schedule.id,
      content: content,
      trigger: UNCalendarNotificationTrigger(dateMatching: triggerComponents, repeats: false)
    )
  }
}
