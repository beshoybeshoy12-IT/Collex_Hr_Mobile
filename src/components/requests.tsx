import { useState } from "react";
import { View } from "react-native";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useErrorText } from "@/lib/use-api";
import { Badge, Button, C, Card, fmtDate, IconTile, money, Notice, Row, Sheet, STATUS_TONE, Txt, type IconName } from "./ui";

export type Leave = {
  id: string; leave_type_name: string; start_date: string; end_date: string; total_days: string; is_half_day: boolean;
  status: string; reason: string; can_cancel?: boolean; entered_by_hr?: boolean; review_remarks?: string | null;
};
export type Req = {
  id: string; request_type: string; status: string; start_date: string | null; end_date: string | null; from_time: string | null;
  to_time: string | null; permission_kind: string | null; amount: string | null; installments?: number | null; destination: string; reason: string;
  addressed_to?: string; can_cancel: boolean; entered_by_hr: boolean; review_remarks: string | null; created_at: string;
};

export const REQUEST_ICON: Record<string, [IconName, string, string]> = {
  PERMISSION: ["exit-outline", "#fdf1de", "#e38a0c"],
  MISSION: ["briefcase-outline", "#e8eefc", "#1f4fd1"],
  WORK_FROM_HOME: ["home-outline", "#e2f2fc", "#0d8bd6"],
  ATTENDANCE_CORRECTION: ["finger-print-outline", "#f3e8fd", "#8b3fd9"],
  SALARY_ADVANCE: ["cash-outline", "#e3f6ee", "#12a36b"],
  SALARY_INCREASE: ["trending-up-outline", "#e3f6ee", "#12a36b"],
  SALARY_CERTIFICATE: ["document-text-outline", "#eef1f7", "#56627f"],
  EXPERIENCE_LETTER: ["ribbon-outline", "#eef1f7", "#56627f"],
  OTHER: ["chatbox-ellipses-outline", "#eef1f7", "#56627f"],
};

/** "Cancel request" with an in-app confirmation sheet. */
export function useCancel(onDone: () => void) {
  const { t } = useI18n();
  const errorText = useErrorText();
  const [path, setPath] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sheet = (
    <Sheet visible={!!path} onClose={() => setPath(null)}>
      <Txt bold size={18}>{t("cancelRequest")}</Txt>
      <Txt muted>{t("confirmCancel")}</Txt>
      {error && <Notice text={error} tone="danger" icon="alert-circle" />}
      <Button
        title={t("cancelRequest")}
        variant="danger"
        loading={busy}
        onPress={async () => {
          if (!path) return;
          setBusy(true);
          setError(null);
          try {
            await api(path, { method: "POST", body: {} });
            setPath(null);
            onDone();
          } catch (e) {
            setError(errorText(e));
          } finally {
            setBusy(false);
          }
        }}
      />
      <Button title={t("no")} variant="ghost" onPress={() => setPath(null)} />
    </Sheet>
  );
  return { ask: (p: string) => { setError(null); setPath(p); }, sheet };
}

export function LeaveCard({ l, onCancel }: { l: Leave; onCancel: (path: string) => void }) {
  const { t, tc, lang } = useI18n();
  return (
    <Card>
      <Row gap={12}>
        <IconTile icon="umbrella-outline" bg="#e3f6ee" color="#12a36b" size={44} />
        <View style={{ flex: 1 }}>
          <Txt bold size={15}>{l.leave_type_name}</Txt>
          <Txt muted size={12}>
            {fmtDate(l.start_date, lang)}{l.end_date !== l.start_date ? ` - ${fmtDate(l.end_date, lang)}` : ""} · {Number(l.total_days)} {t("days")}{l.is_half_day ? ` (${t("halfDay")})` : ""}
          </Txt>
        </View>
        <Badge tone={STATUS_TONE[l.status] ?? "neutral"} label={tc("st_", l.status)} />
      </Row>
      {!!l.reason && <Txt size={13} color={C.muted}>{l.reason}</Txt>}
      {l.entered_by_hr && <Badge tone="info" label={t("enteredByHr")} />}
      {!!l.review_remarks && <Txt size={12} color={C.faint}>{l.review_remarks}</Txt>}
      {l.can_cancel && <Button title={t("cancelRequest")} variant="soft" onPress={() => onCancel(`/leaves/requests/${l.id}/cancel/`)} style={{ height: 40 }} />}
    </Card>
  );
}

export function RequestCard({ r, onCancel }: { r: Req; onCancel: (path: string) => void }) {
  const { t, tc, lang } = useI18n();
  const [icon, bg, color] = REQUEST_ICON[r.request_type] ?? REQUEST_ICON.OTHER;
  return (
    <Card>
      <Row gap={12}>
        <IconTile icon={icon} bg={bg} color={color} size={44} />
        <View style={{ flex: 1 }}>
          <Txt bold size={15}>{tc("rt_", r.request_type)}{r.permission_kind ? ` · ${tc("pk_", r.permission_kind)}` : ""}</Txt>
          {r.start_date ? (
            <Txt muted size={12}>
              {fmtDate(r.start_date, lang)}{r.end_date && r.end_date !== r.start_date ? ` - ${fmtDate(r.end_date, lang)}` : ""}
              {r.from_time ? ` · ${r.from_time.slice(0, 5)} - ${(r.to_time ?? "").slice(0, 5)}` : ""}
            </Txt>
          ) : (
            <Txt muted size={12}>{fmtDate(r.created_at, lang)}</Txt>
          )}
        </View>
        <Badge tone={STATUS_TONE[r.status] ?? "neutral"} label={tc("st_", r.status)} />
      </Row>
      {r.amount && <Txt size={13} color={C.muted}>{t("amount")}: {money(r.amount)} {t("egp")}{r.installments ? ` · ${t("installments")}: ${r.installments}` : ""}</Txt>}
      {!!r.destination && <Txt size={13} color={C.muted}>{t("destination")}: {r.destination}</Txt>}
      {!!r.addressed_to && <Txt size={13} color={C.muted}>{t("addressedTo")}: {r.addressed_to}</Txt>}
      {!!r.reason && <Txt size={13} color={C.muted}>{r.reason}</Txt>}
      {r.entered_by_hr && <Badge tone="info" label={t("enteredByHr")} />}
      {!!r.review_remarks && <Txt size={12} color={C.faint}>{r.review_remarks}</Txt>}
      {r.can_cancel && <Button title={t("cancelRequest")} variant="soft" onPress={() => onCancel(`/requests/${r.id}/cancel/`)} style={{ height: 40 }} />}
    </Card>
  );
}
