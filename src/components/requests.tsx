import { useState } from "react";
import { View } from "react-native";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useErrorText } from "@/lib/use-api";
import { Badge, Button, C, Card, fmtDate, fmtTime, IconTile, money, Notice, Row, Sheet, STATUS_TONE, Txt, type IconName } from "./ui";

export type Leave = {
  id: string; leave_type_name: string; start_date: string; end_date: string; total_days: string; is_half_day: boolean;
  status: string; reason: string; can_cancel?: boolean; entered_by_hr?: boolean; review_remarks?: string | null;
  employee_name?: string;
  /** the acting employee (القائم بالعمل) */
  substitute?: string | null; substitute_name?: string | null; substitute_status?: "" | "PENDING" | "ACCEPTED" | "DECLINED";
  substitute_note?: string; can_respond?: boolean; can_change_substitute?: boolean; requires_substitute?: boolean;
};

const SUB_TONE = { PENDING: "warning", ACCEPTED: "success", DECLINED: "danger" } as const;
export type Req = {
  id: string; request_type: string; status: string; start_date: string | null; end_date: string | null; from_time: string | null;
  to_time: string | null; permission_kind: string | null; amount: string | null; installments?: number | null; destination: string; reason: string;
  addressed_to?: string; can_cancel: boolean; entered_by_hr: boolean; review_remarks: string | null; created_at: string;
};

type Swatch = "warning" | "primary" | "info" | "purple" | "success" | "neutral";
export const REQUEST_ICON: Record<string, [IconName, Swatch]> = {
  PERMISSION: ["exit-outline", "warning"],
  MISSION: ["briefcase-outline", "primary"],
  WORK_FROM_HOME: ["home-outline", "info"],
  ATTENDANCE_CORRECTION: ["finger-print-outline", "purple"],
  SALARY_ADVANCE: ["cash-outline", "success"],
  SALARY_INCREASE: ["trending-up-outline", "success"],
  SALARY_CERTIFICATE: ["document-text-outline", "neutral"],
  EXPERIENCE_LETTER: ["ribbon-outline", "neutral"],
  OTHER: ["chatbox-ellipses-outline", "neutral"],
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

export function LeaveCard({ l, onCancel, onChangeSubstitute }: { l: Leave; onCancel: (path: string) => void; onChangeSubstitute?: (l: Leave) => void }) {
  const { t, tc, lang } = useI18n();
  return (
    <Card>
      <Row gap={12}>
        <IconTile icon="umbrella-outline" bg={C.successSoft} color={C.success} size={44} />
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
      {!!l.substitute_name && (
        <Row gap={8}>
          <Txt size={13} color={C.muted} style={{ flex: 1 }}>{t("substitute")}: {l.substitute_name}</Txt>
          {!!l.substitute_status && <Badge tone={SUB_TONE[l.substitute_status]} label={tc("substituteStatus_", l.substitute_status)} />}
        </Row>
      )}
      {l.substitute_status === "DECLINED" && !!l.substitute_note && <Txt size={12} color={C.faint}>“{l.substitute_note}”</Txt>}
      {l.substitute_status === "PENDING" && l.status === "PENDING" && <Txt size={12} color={C.warningText}>{t("waitingForSubstitute")}</Txt>}
      {!!l.review_remarks && <Txt size={12} color={C.faint}>{l.review_remarks}</Txt>}
      {l.can_change_substitute && onChangeSubstitute && (l.substitute_status === "DECLINED" || !l.substitute) && (
        <Button title={t(l.substitute ? "changeSubstitute" : "addSubstitute")} icon="people-outline" variant="soft" onPress={() => onChangeSubstitute(l)} style={{ height: 40 }} />
      )}
      {l.can_cancel && <Button title={t("cancelRequest")} variant="soft" onPress={() => onCancel(`/leaves/requests/${l.id}/cancel/`)} style={{ height: 40 }} />}
    </Card>
  );
}

export function RequestCard({ r, onCancel }: { r: Req; onCancel: (path: string) => void }) {
  const { t, tc, lang } = useI18n();
  const [icon, swatch] = REQUEST_ICON[r.request_type] ?? REQUEST_ICON.OTHER;
  const bg = C[`${swatch}Soft` as const];
  const color = C[swatch];
  return (
    <Card>
      <Row gap={12}>
        <IconTile icon={icon} bg={bg} color={color} size={44} />
        <View style={{ flex: 1 }}>
          <Txt bold size={15}>{tc("rt_", r.request_type)}{r.permission_kind ? ` · ${tc("pk_", r.permission_kind)}` : ""}</Txt>
          {r.start_date ? (
            <Txt muted size={12}>
              {fmtDate(r.start_date, lang)}{r.end_date && r.end_date !== r.start_date ? ` - ${fmtDate(r.end_date, lang)}` : ""}
              {r.from_time ? ` · ${fmtTime(r.from_time)} - ${fmtTime(r.to_time)}` : ""}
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
