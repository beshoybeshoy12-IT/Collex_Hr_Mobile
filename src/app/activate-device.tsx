import { useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { deviceInfo } from "@/lib/device";
import { useI18n } from "@/lib/i18n";
import { useErrorText } from "@/lib/use-api";
import { Button, C, Card, ErrorBox, Field, Header, IconTile, Input, Notice, Screen, Txt } from "@/components/ui";
import { useTheme } from "@/lib/theme";

/** Bind this phone with the code from HR: it is approved for attendance at once. */
export default function ActivateDevice() {
  useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const errorText = useErrorText();
  const { deviceStatus, refreshDevice } = useAuth();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await api("/me/devices/activate/", { method: "POST", body: { ...(await deviceInfo()), code } });
      await refreshDevice();
      setDone(true);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Header title={t("activateDeviceTitle")} onBack={() => router.back()} />
      <Card style={{ gap: 14, alignItems: "stretch" }}>
        <View style={{ alignItems: "center", gap: 10 }}>
          <IconTile icon="phone-portrait-outline" bg={C.primarySoft} color={C.primary} size={56} />
          <Txt center muted size={13}>{t("activateDeviceHint")}</Txt>
        </View>
        {error && <ErrorBox message={error} />}
        {done || deviceStatus === "APPROVED" ? (
          <>
            <Notice text={t("deviceActivated")} tone="success" icon="checkmark-circle" />
            <Button title={t("done")} onPress={() => router.back()} />
          </>
        ) : (
          <>
            <Field label={t("deviceCode")}>
              <Input ltr value={code} onChangeText={(v) => setCode(v.replace(/\D/g, ""))} keyboardType="number-pad" maxLength={8}
                placeholder="••••••" style={{ textAlign: "center", fontSize: 24, letterSpacing: 8 }} />
            </Field>
            <Button title={t("activateDevice")} icon="checkmark-circle-outline" loading={busy} disabled={code.length < 6} onPress={submit} />
          </>
        )}
      </Card>
    </Screen>
  );
}
