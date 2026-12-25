import { type FC } from "react";
import { Alert, Linking, Pressable, View } from "react-native";

import { Typography } from "@/components/ui/typography";
import { useTheme } from "@/theme/use-theme";
import { t } from "@/translation/use-translation";

const policyUrl = "https://kremec.github.io/subcycle/";
const supportEmail = "klemen.remec@gmail.com";

export const PrivacyAndSupport: FC = () => {
  const { colors, spacing } = useTheme();
  const links = [
    { label: t("settings.privacyPolicy"), url: policyUrl, fallback: policyUrl },
    {
      label: t("settings.contactSupport"),
      url: `mailto:${supportEmail}`,
      fallback: supportEmail,
    },
  ];

  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
      }}
    >
      {links.map((link) => (
        <Pressable
          key={link.url}
          accessibilityRole="link"
          onPress={() =>
            Linking.openURL(link.url).catch(() =>
              Alert.alert(link.label, link.fallback),
            )
          }
          style={(state) => ({
            padding: spacing.md,
            opacity: state.pressed ? 0.5 : 1,
          })}
        >
          <Typography variant="bodySmallSemibold" color={colors.accent}>
            {link.label}
          </Typography>
        </Pressable>
      ))}
    </View>
  );
};
