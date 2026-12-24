import { type FC } from "react";

import { IconName } from "@/components/ui/icon";
import { Switch } from "@/components/ui/switch";
import { SettingsSectionCard } from "@/screens/settings/components/settings-section-card";
import { useSettingsStore } from "@/stores/settings-store";
import { t } from "@/translation/use-translation";

export const PartnerModeSettingsSection: FC = () => {
  const partnerMode = useSettingsStore((state) => state.settings.partnerMode);
  const updateSettings = useSettingsStore((state) => state.updateSettings);

  return (
    <SettingsSectionCard
      icon={IconName.USER_HEART}
      title={t("settings.partnerMode")}
      description={t("settings.partnerModeDescription")}
      right={
        <Switch
          accessibilityLabel={t("settings.partnerMode")}
          value={partnerMode}
          onValueChange={(value) => updateSettings({ partnerMode: value })}
        />
      }
    />
  );
};
