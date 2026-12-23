import { useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { api, unwrap } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useApi, useErrorText } from "@/lib/use-api";
import { Badge, Button, C, Card, Empty, ErrorBox, fmtDate, Header, IconTile, Input, Loading, Notice, Row, Screen, Sheet, Txt } from "@/components/ui";
import { useTheme } from "@/lib/theme";
import type { Leave } from "@/components/requests";

/** Acting employee (القائم بالعمل): colleagues' leaves in which I'm asked to, or will, cover their work. */
export default function Covering() {
  useTheme();
  const { t, lang } = useI18n();
  const router = useRouter();
  const errorText = useErrorText();
  const { data, error, loading, refreshing, reload } = useApi<Leave[]>("/me/leaves/covering/", (b) => unwrap<Leave[]>(b) ?? []);
  const [declining, setDeclining] = useState<Leave | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  const answer = async (l: Leave, accept: boolean, reason = "") => {
    setBusy(true);
    setFailed(null);
    try {
      await api(`/me/leaves/${l.id}/substitute-answer/`, { method: "POST", body: { accept, note: reason } });
      setDeclining(null);
      setNote("");
      reload();
    } catch (e) {
      setFailed(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen refreshing={refreshing} onRefresh={reload}>
      <Header title={t("coveringTitle")} subtitle={t("coveringHint")} onBack={() => router.back()} />
      {error && <ErrorBox message={error} onRetry={reload} />}
      {failed && !declining && <Notice text={failed} tone="danger" icon="alert-circle" />}
      {loading && !data && <Loading />}
      {data?.length === 0 && <Empty text={t("nothingHere")} icon="people-outline" />}
      {data?.map((l) => {
        const now = l.status === "APPROVED" && l.substitute_status === "ACCEPTED" && l.start_date <= today && today <= l.end_date;
        return (
          <Card key={l.id} style={now ? { borderColor: C.primary } : undefined}>
            <Row gap={12}>
              <IconTile icon="people-outline" bg={C.primarySoft} color={C.primary} size={44} />
              <View style={{ flex: 1 }}>
                <Txt bold size={15}>{l.employee_name}</Txt>
                <Txt muted size={12}>
                  {l.leave_type_name} · {fmtDate(l.start_date, lang)}{l.end_date !== l.start_date ? ` - ${fmtDate(l.end_date, lang)}` : ""} · {Number(l.total_days)} {t("days")}
                </Txt>
              </View>
              {now && <Badge tone="accent" label={t("actingNowBadge")} />}
            </Row>
            <Txt size={13} color={C.muted}>
              {now ? t("actingNow") : l.can_respond ? t("coveringAsked") : l.status === "APPROVED" ? t("actingUpcoming") : t("coveringAccepted")}
            </Txt>
            {l.can_respond && (
              <Row gap={10}>
                <Button title={t("acceptActing")} variant="success" icon="checkmark" loading={busy} style={{ flex: 1, height: 42 }} onPress={() => answer(l, true)} />
                <Button title={t("declineActing")} variant="danger" icon="close" style={{ flex: 1, height: 42 }} onPress={() => { setFailed(null); setDeclining(l); }} />
              </Row>
            )}
          </Card>
        );
      })}

      <Sheet visible={!!declining} onClose={() => setDeclining(null)}>
        <Txt bold size={18}>{t("declineActing")} · {declining?.employee_name}</Txt>
        {failed && <Notice text={failed} tone="danger" icon="alert-circle" />}
        <Input multiline placeholder={t("declineActingReason")} value={note} onChangeText={setNote} />
        <Button title={t("confirm")} variant="danger" loading={busy} onPress={() => declining && answer(declining, false, note)} />
        <Button title={t("cancel")} variant="ghost" onPress={() => setDeclining(null)} />
      </Sheet>
    </Screen>
  );
}
