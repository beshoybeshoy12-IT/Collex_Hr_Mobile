import { useState } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { list, unwrap } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { Badge, C, Card, Empty, ErrorBox, fmtTime, isoDate, Loading, PageTitle, Row, Screen, STATUS_TONE, TAB_BAR_SPACE, Txt } from "@/components/ui";
import { useTheme } from "@/lib/theme";

type Rec = {
  id: string;
  date: string;
  status: string;
  first_check_in: string | null;
  last_check_out: string | null;
  total_work_hours: string;
  late_entry_minutes: number;
  early_exit_minutes: number;
};

const statusColor = (status: string): string =>
  ({
  PRESENT: C.success, LATE: C.warning, ABSENT: C.danger, HALF_DAY: C.warning, ON_LEAVE: C.info, ON_MISSION: C.info, HOLIDAY: C.primary, WEEKEND: C.weekend,
  } as Record<string, string>)[status] ?? C.faint;

export default function AttendanceScreen() {
  useTheme();
  const { t, tc, lang, rtl } = useI18n();
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const y = month.getFullYear();
  const mo = month.getMonth() + 1;
  const from = isoDate(month);
  const to = isoDate(new Date(y, mo, 0));

  const records = useApi<Rec[]>(`/me/attendance/?from_date=${from}&to_date=${to}&page_size=62&ordering=-date`, (b) => list<Rec>(b));
  const summary = useApi<Record<string, number>>(`/me/attendance/summary/?year=${y}&month=${mo}`, unwrap);

  const shift = (delta: number) => setMonth(new Date(y, mo - 1 + delta, 1));
  const isCurrent = (() => { const n = new Date(); return n.getFullYear() === y && n.getMonth() + 1 === mo; })();
  const title = month.toLocaleDateString(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { month: "long", year: "numeric" });
  const s = summary.data;

  return (
    <Screen refreshing={records.refreshing} onRefresh={() => { records.reload(); summary.reload(); }} bottomInset={TAB_BAR_SPACE}>
      <PageTitle title={t("attendance")} />
      <Card style={{ paddingVertical: 8, paddingHorizontal: 8 }}>
        <Row>
          <Pressable onPress={() => shift(-1)} hitSlop={10} style={{ padding: 8 }}>
            <Ionicons name={rtl ? "chevron-forward" : "chevron-back"} size={22} color={C.primary} />
          </Pressable>
          <Txt center bold size={16} style={{ flex: 1 }}>{title}</Txt>
          <Pressable onPress={() => shift(1)} disabled={isCurrent} hitSlop={10} style={{ padding: 8, opacity: isCurrent ? 0.25 : 1 }}>
            <Ionicons name={rtl ? "chevron-back" : "chevron-forward"} size={22} color={C.primary} />
          </Pressable>
        </Row>
      </Card>

      {s && (
        <View style={{ flexDirection: rtl ? "row-reverse" : "row", flexWrap: "wrap", gap: 10 }}>
          <Tile label={t("presentDays")} value={s.present_days} color={C.success} />
          <Tile label={t("lateDays")} value={s.late_days} color={C.warning} />
          <Tile label={t("absentDays")} value={s.absent_days} color={C.danger} />
          <Tile label={t("leaves")} value={s.leave_days} color={C.info} />
          <Tile label={t("workHours")} value={Math.round(s.total_work_hours ?? 0)} color={C.primary} />
          <Tile label={t("overtime")} value={Number(Number(s.total_overtime_hours ?? 0).toFixed(1))} color={C.purple} />
        </View>
      )}

      {records.error && <ErrorBox message={records.error} onRetry={records.reload} />}
      {records.loading && !records.data && <Loading />}
      {records.data && records.data.length === 0 && <Empty text={t("noRecords")} icon="calendar-outline" />}
      {records.data?.map((r) => {
        const d = new Date(`${r.date}T12:00:00`);
        const day = d.toLocaleDateString(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { weekday: "short" });
        const off = r.status === "WEEKEND" || r.status === "HOLIDAY";
        const color = statusColor(r.status);
        return (
          <Card key={r.id} style={{ paddingVertical: 12, opacity: off ? 0.7 : 1 }}>
            <Row gap={12}>
              <View style={{ width: 54, height: 58, borderRadius: 16, backgroundColor: off ? C.offDay : C.primarySoft, alignItems: "center", justifyContent: "center" }}>
                <Txt center bold size={20} color={off ? C.muted : C.primaryDark}>{String(d.getDate())}</Txt>
                <Txt center size={11} color={C.muted}>{day}</Txt>
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <Badge tone={STATUS_TONE[r.status] ?? "neutral"} label={tc("st_", r.status)} />
                {(r.first_check_in || r.last_check_out) && (
                  <Row gap={14}>
                    <Row gap={4}><Ionicons name="log-in-outline" size={15} color={C.success} /><Txt size={13} weight="semibold">{fmtTime(r.first_check_in)}</Txt></Row>
                    <Row gap={4}><Ionicons name="log-out-outline" size={15} color={C.danger} /><Txt size={13} weight="semibold">{fmtTime(r.last_check_out)}</Txt></Row>
                    <Txt muted size={12}>{Number(r.total_work_hours).toFixed(1)} {t("hours")}</Txt>
                  </Row>
                )}
                {(r.late_entry_minutes > 0 || r.early_exit_minutes > 0) && (
                  <Txt size={12} color={C.warningText}>
                    {r.late_entry_minutes > 0 ? `${t("late")} ${r.late_entry_minutes} ${t("minutes")}` : ""}
                    {r.late_entry_minutes > 0 && r.early_exit_minutes > 0 ? " · " : ""}
                    {r.early_exit_minutes > 0 ? `${t("earlyExit")} ${r.early_exit_minutes} ${t("minutes")}` : ""}
                  </Txt>
                )}
              </View>
              <View style={{ width: 4, alignSelf: "stretch", borderRadius: 2, backgroundColor: color }} />
            </Row>
          </Card>
        );
      })}
    </Screen>
  );
}

function Tile({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <Card style={{ width: "31%", flexGrow: 1, padding: 12, alignItems: "center", gap: 0 }}>
      <Txt center bold size={22} color={color}>{String(value ?? 0)}</Txt>
      <Txt center muted size={11}>{label}</Txt>
    </Card>
  );
}
