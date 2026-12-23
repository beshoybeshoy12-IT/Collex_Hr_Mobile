import { useState } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api, ApiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useErrorText } from "@/lib/use-api";
import { Button, C, Card, ErrorBox, Field, Header, IconTile, Input, Row, Screen, Txt } from "@/components/ui";
import { useTheme } from "@/lib/theme";

const EMPTY = { first_name: "", last_name: "", phone_number: "", email: "", national_id: "", job_note: "", password: "", confirm_password: "" };

/** Ask for an account: it waits for HR, who accept it (and add the employee) or reject it. */
export default function Register() {
  useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const errorText = useErrorText();
  const [f, setF] = useState(EMPTY);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof EMPTY, v: string) => { setF((x) => ({ ...x, [k]: v })); setFieldErrors((e) => ({ ...e, [k]: "" })); };
  const mismatch = !!f.confirm_password && f.password !== f.confirm_password;
  const ready = f.first_name.trim() && f.last_name.trim() && f.phone_number.trim() && f.password.length >= 10 && !mismatch && f.confirm_password && agree;

  const submit = async () => {
    setBusy(true);
    setError(null);
    setFieldErrors({});
    try {
      await api("/auth/signup/", { method: "POST", auth: false, body: { ...f, client: "app" } });
      setDone(true);
    } catch (e) {
      if (e instanceof ApiError && e.details && typeof e.details === "object") {
        setFieldErrors(Object.fromEntries(Object.entries(e.details as Record<string, unknown>).map(([k, v]) => [k, Array.isArray(v) ? String(v[0]) : String(v)])));
      }
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Screen>
        <Header title={t("signupTitle")} onBack={() => router.back()} />
        <Card style={{ gap: 14, alignItems: "center" }}>
          <IconTile icon="checkmark-circle" bg={C.successSoft} color={C.success} size={60} />
          <Txt bold size={18} center>{t("signupDoneTitle")}</Txt>
          <Txt muted center>{t("signupDoneText")}</Txt>
        </Card>
        <Button title={t("backToSignIn")} onPress={() => router.replace("/login")} />
      </Screen>
    );
  }

  const field = (k: keyof typeof EMPTY, label: string, opts: { optional?: boolean; hint?: string; ltr?: boolean; keyboard?: "phone-pad" | "email-address" | "number-pad"; password?: boolean; max?: number } = {}) => (
    <Field label={opts.optional ? `${label} (${t("optional")})` : label} hint={fieldErrors[k] || opts.hint}>
      <Input value={f[k]} onChangeText={(v) => set(k, v)} ltr={opts.ltr} keyboardType={opts.keyboard} maxLength={opts.max}
        password={opts.password} secureTextEntry={opts.password} autoCapitalize={opts.ltr ? "none" : "words"}
        style={fieldErrors[k] ? { borderColor: C.danger } : undefined} />
    </Field>
  );

  return (
    <Screen>
      <Header title={t("signupTitle")} subtitle={t("signupSubtitle")} onBack={() => router.back()} />
      {error && <ErrorBox message={error} />}
      <Card style={{ gap: 12 }}>
        <Row gap={10}>
          <View style={{ flex: 1 }}>{field("first_name", t("firstName"))}</View>
          <View style={{ flex: 1 }}>{field("last_name", t("lastName"))}</View>
        </Row>
        {field("phone_number", t("mobileNumber"), { ltr: true, keyboard: "phone-pad", hint: t("signupMobileHint") })}
        {field("email", t("email"), { optional: true, ltr: true, keyboard: "email-address" })}
        {field("national_id", t("nationalId"), { optional: true, ltr: true, keyboard: "number-pad", max: 14 })}
        {field("job_note", t("signupJobNote"), { optional: true })}
      </Card>
      <Card style={{ gap: 12 }}>
        {field("password", t("password"), { ltr: true, password: true, hint: t("passwordRules") })}
        <Field label={t("confirmPassword")} hint={mismatch ? t("passwordsDontMatch") : fieldErrors.confirm_password}>
          <Input value={f.confirm_password} onChangeText={(v) => set("confirm_password", v)} ltr password secureTextEntry autoCapitalize="none" />
        </Field>
      </Card>
      <Pressable onPress={() => setAgree(!agree)} hitSlop={6} accessibilityRole="checkbox" accessibilityState={{ checked: agree }}>
        <Row gap={10} style={{ alignItems: "flex-start" }}>
          <Ionicons name={agree ? "checkbox" : "square-outline"} size={22} color={agree ? C.primary : C.muted} />
          <Txt size={13} style={{ flex: 1 }}>{t("signupConsent")}</Txt>
        </Row>
      </Pressable>
      <Txt size={12} color={C.faint}>{t("signupReviewNote")}</Txt>
      <Button title={t("signupSubmit")} icon="send" loading={busy} disabled={!ready} onPress={submit} />
    </Screen>
  );
}
