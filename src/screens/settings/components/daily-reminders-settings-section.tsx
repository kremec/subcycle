import { Fragment, type FC, useState } from "react";
import { View } from "react-native";

import { format } from "date-fns";

import { ListRow } from "@/components/list-row";
import { Button } from "@/components/ui/button";
import { Icon, IconName } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { Switch } from "@/components/ui/switch";
import { ensureReminderPermissions } from "@/notifications/ensure-reminder-permissions";
import { SettingsSectionCard } from "@/screens/settings/components/settings-section-card";
import { TimePickerDialog } from "@/screens/settings/components/time-picker-dialog";
import { useSettingsStore } from "@/stores/settings-store";
import { useTheme } from "@/theme/use-theme";
import { t } from "@/translation/use-translation";

interface DailyRemindersSettingsSectionProps {
  type: "pill" | "partner";
}

export const DailyRemindersSettingsSection: FC<
  DailyRemindersSettingsSectionProps
> = (props) => {
  const { type } = props;
  const enabledKey = `${type}NotificationsEnabled` as const;
  const timesKey = `${type}NotificationTimes` as const;
  const title = t(
    type === "pill"
      ? "settings.pillReminders"
      : "settings.partnerInsightReminders",
  );
  const enabled = useSettingsStore((state) => state.settings[enabledKey]);
  const times = useSettingsStore((state) => state.settings[timesKey]);
  const updateSettings = useSettingsStore((state) => state.updateSettings);

  const theme = useTheme();
  const sortedTimes = times
    .map((time, index) => ({ time, index }))
    .sort((left, right) => left.time.localeCompare(right.time));
  const [pickerTarget, setPickerTarget] = useState<{
    time: string;
    index?: number;
  } | null>(null);

  return (
    <Fragment>
      <SettingsSectionCard
        icon={IconName.ALARM}
        title={title}
        description={t("settings.dailyNotifications")}
        right={
          (enabled || times.length > 0) && (
            <Switch
              accessibilityLabel={title}
              value={enabled}
              onValueChange={(nextEnabled) => {
                updateSettings({ [enabledKey]: nextEnabled });
                if (nextEnabled) {
                  ensureReminderPermissions();
                }
              }}
            />
          )
        }
      >
        {enabled && (
          <View style={{ gap: theme.spacing.md }}>
            {sortedTimes.map((item) => {
              const { time, index } = item;
              return (
                <ListRow
                  key={`${time}-${index}`}
                  title={t("settings.notificationTime")}
                  description={time}
                  onPress={() => setPickerTarget(item)}
                  right={
                    <IconButton
                      accessibilityLabel={t("settings.deleteReminder")}
                      onPress={() =>
                        updateSettings({
                          [timesKey]: times.filter(
                            (_, itemIndex) => itemIndex !== index,
                          ),
                          [enabledKey]: times.length > 1,
                        })
                      }
                    >
                      <Icon
                        name={IconName.TRASH}
                        color={theme.colors.text}
                        size={18}
                      />
                    </IconButton>
                  }
                />
              );
            })}
          </View>
        )}

        {(enabled || times.length === 0) && (
          <View
            style={{
              alignItems: sortedTimes.length === 0 ? "flex-start" : "flex-end",
              marginTop: theme.spacing.md,
            }}
          >
            <Button
              variant="outline"
              leftAccessory={
                <Icon
                  name={IconName.PLUS}
                  color={theme.colors.text}
                  size={16}
                />
              }
              onPress={() =>
                setPickerTarget({ time: format(new Date(), "HH:mm") })
              }
            >
              {t("settings.addReminder")}
            </Button>
          </View>
        )}
      </SettingsSectionCard>

      <TimePickerDialog
        visible={pickerTarget !== null}
        value={pickerTarget?.time ?? "00:00"}
        onClose={() => setPickerTarget(null)}
        onSave={(time) => {
          const nextTimes = [...times];
          nextTimes[pickerTarget?.index ?? times.length] = time;

          updateSettings({
            [timesKey]: nextTimes,
            [enabledKey]: true,
          });
          ensureReminderPermissions();

          setPickerTarget(null);
        }}
      />
    </Fragment>
  );
};
