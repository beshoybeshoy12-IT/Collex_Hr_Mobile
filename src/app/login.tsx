import { useEffect, useState } from "react";
import { Image, KeyboardAvoidingView, Pressable, ScrollView, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api, ApiError, getServer } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { getItem } from "@/lib/storage";
import { useErrorText } from "@/lib/use-api";
import { Button, C, Card, ErrorBox, F, Field, Input, Notice, Row, shadow, Txt } from "@/components/ui";
import { useTheme } from "@/lib/theme";

type Mode = "signin" | "forgot" | "reset";

export default function Login() {
  useTheme();
  const { t, lang, setLang } = useI18n();
  const { signIn } = useAuth();
  const router = useRouter();
  const errorText = useErrorText();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [show, setShow] = useState(false);

  // only the email is remembered — never the password
  useEffect(() => {
    getItem("lastEmail").then((saved) => saved && setEmail((e) => e || saved));
  }, []);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      if (e instanceof ApiError && e.status === 0) setError(t("cantReachServer"));
      // a request waiting for HR (or rejected) says so; anything else is "wrong details"
      else if (e instanceof ApiError && e.status === 401 && !e.code.startsWith("SIGNUP_")) setError(t("wrongCredentials"));
      else setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <LinearGradient colors={[C.heroFrom, C.heroTo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingTop: insets.top + 10, paddingBottom: 70, paddingHorizontal: 18, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, overflow: "hidden" }}>
        <View style={{ position: "absolute", width: 240, height: 240, borderRadius: 120, backgroundColor: "rgba(255,255,255,0.06)", top: -80, right: -70 }} />
        <View style={{ position: "absolute", width: 160, height: 160, borderRadius: 80, backgroundColor: "rgba(255,255,255,0.05)", bottom: -50, left: -40 }} />
        <Row style={{ justifyContent: "space-between" }}>
          <Pressable onPress={() => setLang(lang === "ar" ? "en" : "ar")} hitSlop={10} style={{ backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 }}>
            <Row gap={6}>
              <Ionicons name="language" size={16} color="#fff" />
              <Txt color="#fff" weight="semibold" size={13}>{lang === "ar" ? "English" : "العربية"}</Txt>
            </Row>
          </Pressable>
          <Pressable onPress={() => router.push("/server")} hitSlop={10} style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: "rgba(255,255,255,0.12)", alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="settings-outline" size={19} color="#fff" />
          </Pressable>
        </Row>
        <View style={{ alignItems: "center", marginTop: 26, gap: 12 }}>
          <Image source={require("../../assets/logo-white.png")} style={{ width: 78, height: 78 }} resizeMode="contain" />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={{ color: "#fff", fontSize: 30, fontFamily: F.bold }}>Collex</Text>
            <View style={{ backgroundColor: "rgba(255,255,255,0.16)", borderRadius: 9, paddingHorizontal: 9, paddingVertical: 2 }}>
              <Text style={{ color: "#fff", fontFamily: F.bold, fontSize: 15 }}>HR</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 30, marginTop: -46 }} keyboardShouldPersistTaps="handled">
        <KeyboardAvoidingView behavior="height">
        <Card style={[{ gap: 14, padding: 20, borderRadius: 26 }, shadow, { shadowOpacity: 0.12 }]}>
          <Txt size={18} bold>{mode === "signin" ? t("signIn") : t("forgotPassword")}</Txt>
          <Txt muted size={13}>{mode === "signin" ? t("signInHint") : t("forgotHint")}</Txt>
          {error && <ErrorBox message={error} />}
          {info && <Notice text={info} tone="success" icon="checkmark-circle" />}

          <Field label={t("loginId")}>
            <Input ltr value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} autoComplete="username" placeholder="name@company.com · 01xxxxxxxxx · 1023" editable={mode !== "reset"} />
          </Field>

          {mode === "signin" && (
            <Field label={t("password")}>
              <View>
                <Input ltr password value={password} onChangeText={setPassword} secureTextEntry={!show} autoCapitalize="none" autoComplete="password" style={{ paddingEnd: 44 }} />
                <Pressable onPress={() => setShow(!show)} style={{ position: "absolute", right: 12, top: 14 }} hitSlop={10}>
                  <Ionicons name={show ? "eye-off-outline" : "eye-outline"} size={20} color={C.muted} />
                </Pressable>
              </View>
            </Field>
          )}

          {mode === "reset" && (
            <>
              <Field label={t("code")}>
                <Input ltr value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} />
              </Field>
              <Field label={t("newPassword")} hint={t("passwordRules")}>
                <Input ltr value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />
              </Field>
            </>
          )}

          {mode === "signin" && (
            <Button
              title={t("signIn")}
              icon="log-in-outline"
              loading={busy}
              disabled={!email || !password}
              onPress={() => run(async () => { await signIn(email, password); })}
            />
          )}
          {mode === "forgot" && (
            <Button
              title={t("sendCode")}
              loading={busy}
              disabled={!email}
              onPress={() => run(async () => {
                await api("/auth/forgot-password/", { method: "POST", auth: false, body: { email: email.trim().toLowerCase() } });
                setPassword("");
                setMode("reset");
              })}
            />
          )}
          {mode === "reset" && (
            <Button
              title={t("save")}
              loading={busy}
              disabled={code.length < 6 || password.length < 10}
              onPress={() => run(async () => {
                await api("/auth/reset-password/", { method: "POST", auth: false, body: { email: email.trim().toLowerCase(), code, new_password: password } });
                setInfo(t("resetDone"));
                setPassword("");
                setCode("");
                setMode("signin");
              })}
            />
          )}

          <Pressable onPress={() => { setError(null); setInfo(null); setMode(mode === "signin" ? "forgot" : "signin"); }} hitSlop={8}>
            <Txt center weight="semibold" color={C.primary}>{mode === "signin" ? t("forgotPassword") : t("signIn")}</Txt>
          </Pressable>
          {mode === "signin" && (
            <Pressable onPress={() => router.push("/register")} hitSlop={8} style={{ borderTopWidth: 1, borderTopColor: C.border, paddingTop: 12 }}>
              <Txt center size={13} color={C.muted}>{t("noAccount")} <Txt size={13} weight="semibold" color={C.primary}>{t("requestAccount")}</Txt></Txt>
            </Pressable>
          )}
        </Card>

        <Txt center size={12} color={C.faint} style={{ marginTop: 18 }}>{getServer().replace(/^https?:\/\//, "")}</Txt>
        </KeyboardAvoidingView>
      </ScrollView>
    </View>
  );
}
