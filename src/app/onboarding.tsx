import { type FC } from "react";

import { OnboardingScreen } from "@/screens/onboarding/onboarding-screen";
import { useSettingsStore } from "@/stores/settings-store";

const OnboardingRoute: FC = () => {
  const updateSettings = useSettingsStore((state) => state.updateSettings);

  return (
    <OnboardingScreen onContinue={() => updateSettings({ onboarded: true })} />
  );
};

export default OnboardingRoute;
