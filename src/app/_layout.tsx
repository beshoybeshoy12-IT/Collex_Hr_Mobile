import { useEffect } from "react";
import { AppState, View } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { SafeAreaProvider } from "react-native-safe-area-context";
import {
  IBMPlexSansArabic_400Regular,
  IBMPlexSansArabic_500Medium,
  IBMPlexSansArabic_600SemiBold,
  IBMPlexSansArabic_700Bold,
  useFonts,
} from "@expo-google-fonts/ibm-plex-sans-arabic";
import { apiBase } from "@/lib/api";
import { AuthProvider, useAuth } from "@/lib/auth";
import { I18nProvider, useI18n } from "@/lib/i18n";
import { ThemeProvider, useTheme } from "@/lib/theme";
import { UnreadProvider } from "@/lib/unread";
import { C, Loading } from "@/components/ui";

function Gate() {
  const { ready, user } = useAuth();
  const { setLang } = useI18n();
  const { setClock } = useTheme();
  const segments = useSegments();
  const router = useRouter();
  const first = segments[0] as string | undefined;

  useEffect(() => {
    if (!ready) return;
    const open = first === "login" || first === "server" || first === "register";
    if (!user && !open) router.replace("/login");
    else if (user?.must_change_password && first !== "change-password") router.replace("/change-password");
    else if (user && !user.must_change_password && open) router.replace("/");
  }, [ready, user, first, router]);

  useEffect(() => {
    if (user?.preferred_language) setLang(user.preferred_language);
  }, [user?.preferred_language, setLang]);

  // the company's time format (set on the web): at start and whenever the app comes back
  useEffect(() => {
    if (!ready) return;
    const sync = () =>
      fetch(`${apiBase()}/health/`)
        .then((r) => r.json())
        .then((d) => (d?.time_format === "12h" || d?.time_format === "24h") && setClock(d.time_format))
        .catch(() => {});
    sync();
    const sub = AppState.addEventListener("change", (s) => s === "active" && sync());
    return () => sub.remove();
  }, [ready, setClock]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: "center" }}><Loading /></View>;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: "slide_from_right" }} />;
}

function Shell() {
  const { dark } = useTheme();
  // the window behind the screens, seen during transitions and the keyboard
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(C.bg).catch(() => {});
  }, [dark]);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style={dark ? "light" : "dark"} />
      <Gate />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    IBMPlexSansArabic_400Regular,
    IBMPlexSansArabic_500Medium,
    IBMPlexSansArabic_600SemiBold,
    IBMPlexSansArabic_700Bold,
  });
  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <I18nProvider>
          <AuthProvider>
            <UnreadProvider>
              <Shell />
            </UnreadProvider>
          </AuthProvider>
        </I18nProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
