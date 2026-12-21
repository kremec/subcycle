package expo.modules.subcyclereminders

import android.Manifest
import android.app.AlarmManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import expo.modules.interfaces.permissions.Permissions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers

class SubcycleRemindersModule : Module() {
    private val moduleScope = CoroutineScope(Dispatchers.IO)

    private val context: Context
        get() = appContext.reactContext ?: throw IllegalStateException("React context not available")

    override fun definition() = ModuleDefinition {
        Name("SubcycleReminders")

        Events("reminderAction")

        OnCreate {
            ReminderEventEmitter.emit = { payload ->
                sendEvent("reminderAction", payload)
            }
        }

        OnDestroy {
            ReminderEventEmitter.emit = null
        }

        AsyncFunction("appendDebugLog") { line: String ->
            LocalLog.appendLine(context, line)
        }.runOnQueue(moduleScope)

        AsyncFunction("getBackupDirectoryUri") {
            Uri.fromFile(AppStorage.backupsDirectory(context)).toString()
        }.runOnQueue(moduleScope)

        AsyncFunction("requestPermissions") { promise: Promise ->
            val permissions = appContext.permissions
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                permissions?.hasGrantedPermissions(Manifest.permission.POST_NOTIFICATIONS) != true
            ) {
                Permissions.askForPermissionsWithPermissionsManager(
                    permissions, promise, Manifest.permission.POST_NOTIFICATIONS
                )
            } else {
                promise.resolve(null)
            }
        }

        AsyncFunction("getBatteryOptimizationStatus") {
            mapOf("ignored" to isIgnoringBatteryOptimizations())
        }.runOnQueue(moduleScope)

        AsyncFunction("ensureExactAlarmPermission") {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
                !context.getSystemService(AlarmManager::class.java).canScheduleExactAlarms()
            ) {
                val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM)
                    .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                openSettingsIntent(intent)
            }
        }

        AsyncFunction("openBatteryOptimizationSettings") {
            if (!isIgnoringBatteryOptimizations()) {
                val intent = Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
                    .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                openSettingsIntent(intent)
            }
        }

        AsyncFunction("replaceSchedules") { pills: List<Map<String, Any?>>, periods: List<Map<String, Any?>> ->
            val pillSchedules = pills.map { item ->
                PillSchedule(
                    id = item["id"] as String,
                    hour = (item["hour"] as Number).toInt(),
                    minute = (item["minute"] as Number).toInt()
                )
            }
            val periodSchedules = periods.map { item ->
                MenstruationSchedule(
                    id = item["id"] as String,
                    date = item["date"] as String,
                    hour = (item["hour"] as Number).toInt(),
                    minute = (item["minute"] as Number).toInt(),
                    daysBefore = (item["daysBefore"] as Number).toInt(),
                    customMessage = item["customMessage"] as? String
                )
            }
            val scheduler = ReminderScheduler(context)
            scheduler.replacePillSchedules(pillSchedules)
            scheduler.replaceMenstruationSchedules(periodSchedules)
            true
        }.runOnQueue(moduleScope)
    }

    private fun isIgnoringBatteryOptimizations(): Boolean {
        val powerManager =
            context.getSystemService(Context.POWER_SERVICE) as PowerManager
        return powerManager.isIgnoringBatteryOptimizations(context.packageName)
    }

    private fun openSettingsIntent(intent: Intent) {
        val packageManager = context.packageManager
        if (intent.resolveActivity(packageManager) != null) {
            context.startActivity(intent)
            return
        }

        val appSettingsIntent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
            .setData(Uri.parse("package:${context.packageName}"))
            .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        if (appSettingsIntent.resolveActivity(packageManager) != null) {
            context.startActivity(appSettingsIntent)
            return
        }

        val settingsIntent = Intent(Settings.ACTION_SETTINGS)
            .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(settingsIntent)
    }
}
