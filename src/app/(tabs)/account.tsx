import { useState } from "react";
import { Image, View } from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { appVersion } from "@/lib/device";
import { useI18n, type Lang } from "@/lib/i18n";
import { useUnread } from "@/lib/unread";
import { Badge, Button, C, Card, fmtDate, ListItem, PageTitle, Row, Screen, Segmented, SectionTitle, Sheet, TAB_BAR_SPACE, Txt } from "@/components/ui";
import { useTheme } from "@/lib/theme";

export default function AccountScreen() {
  const theme = useTheme();
  const { t, lang, setLang } = useI18n();
  const { user, me, signOut, canApprove } = useAuth();
  const { unread } = useUnread();
  const router = useRouter();
  const [askSignOut, setAskSignOut] = useState(false);
  const e = me?.employee;
  const words = (user?.full_name ?? "").trim().split(/\s+/);
  const initials = (words[0]?.[0] ?? "") + (words.length > 1 ? words[words.length - 1][0] : "");

  const changeLang = (next: Lang) => {
    setLang(next);
    api("/auth/profile/", { method: "PATCH", body: { preferred_language: next } }).catch(() => {});
  };

  return (
    <Screen bottomInset={TAB_BAR_SPACE}>
      <PageTitle title={t("tabAccount")} />

      <LinearGradient colors={[C.heroFrom, C.heroTo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 28, padding: 18, gap: 14 }}>
        <Row gap={14}>
          <View style={{ width: 60, height: 60, borderRadius: 20, backgroundColor: C.avatar, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
            {user?.avatar ? <Image source={{ uri: user.avatar }} style={{ width: 60, height: 60 }} /> : <Txt bold size={20} color={C.avatarText}>{initials.toUpperCase()}</Txt>}
          </View>
          <View style={{ flex: 1 }}>
            <Txt bold size={19} color="#fff">{user?.full_name}</Txt>
            <Txt size={13} color="rgba(255,255,255,0.75)" style={{ writingDirection: "ltr" }}>{user?.email}</Txt>
          </View>
        </Row>
        {e && (
          <View style={{ backgroundColor: "rgba(255,255,255,0.10)", borderRadius: 18, padding: 12, gap: 8 }}>
            <Info label={t("employeeCode")} value={e.employee_code ?? e.employee_id} />
            <Info label={t("department")} value={e.department_name} />
            <Info label={t("designation")} value={e.designation_title} />
            {!!e.headed_units?.length && <Info label={t("heads")} value={e.headed_units.map((u: { name: string }) => u.name).join("، ")} />}
            {me?.manager && <Info label={t("manager")} value={me.manager.name} />}
            <Info label={t("joined")} value={fmtDate(e.date_of_joining, lang)} />
          </View>
        )}
      </LinearGradient>

      <SectionTitle>{t("services")}</SectionTitle>
      <Card style={{ padding: 6, gap: 0 }}>
        <ListItem icon="notifications-outline" title={t("notifications")} onPress={() => router.push("/notifications")} right={unread > 0 ? <Badge tone="danger" label={String(unread)} /> : undefined} />
        {canApprove && <ListItem icon="checkmark-done-outline" title={t("approvals")} tone={C.warningSoft} iconColor={C.warning} onPress={() => router.push("/approvals")} />}
        <ListItem icon="wallet-outline" title={t("payslips")} tone={C.successSoft} iconColor={C.success} onPress={() => router.push("/payslips")} />
        <ListItem icon="documents-outline" title={t("otherRequestsTitle")} tone={C.purpleSoft} iconColor={C.purple} onPress={() => router.push("/requests")} />
        <ListItem icon="briefcase-outline" title={t("myActions")} tone={C.neutralSoft} iconColor={C.neutral} onPress={() => router.push("/actions")} />
        <ListItem icon="phone-portrait-outline" title={t("myDevices")} tone={C.infoSoft} iconColor={C.info} onPress={() => router.push("/devices")} />
      </Card>

      <SectionTitle>{t("settings")}</SectionTitle>
      <Card style={{ gap: 12 }}>
        <Txt weight="semibold">{t("language")}</Txt>
        <Segmented value={lang} onChange={changeLang} options={[{ value: "ar", label: "العربية" }, { value: "en", label: "English" }]} />
        <Txt weight="semibold">{t("appearance")}</Txt>
        <Segmented
          value={theme.mode}
          onChange={theme.setMode}
          options={[{ value: "light", label: t("themeLight") }, { value: "dark", label: t("themeDark") }, { value: "system", label: t("themeSystem") }]}
        />
      </Card>
      <Card style={{ padding: 6, gap: 0 }}>
        <ListItem icon="key-outline" title={t("changePassword")} onPress={() => router.push("/change-password")} />
        <ListItem icon="log-out-outline" title={t("signOut")} tone={C.dangerSoft} iconColor={C.danger} onPress={() => setAskSignOut(true)} />
      </Card>
      <Txt center muted size={12}>{t("appVersion")} {appVersion()}</Txt>

      <Sheet visible={askSignOut} onClose={() => setAskSignOut(false)}>
        <Txt bold size={18}>{t("signOut")}</Txt>
        <Txt muted>{t("confirmSignOut")}</Txt>
        <Button title={t("signOut")} variant="danger" onPress={() => { setAskSignOut(false); signOut(); }} />
        <Button title={t("cancel")} variant="ghost" onPress={() => setAskSignOut(false)} />
      </Sheet>
    </Screen>
  );
}

function Info({ label, value }: { label: string; value?: string | null }) {
  return (
    <Row>
      <Txt size={13} color="rgba(255,255,255,0.7)" style={{ flex: 1 }}>{label}</Txt>
      <Txt size={13} weight="semibold" color="#fff">{value || "—"}</Txt>
    </Row>
  );
}
