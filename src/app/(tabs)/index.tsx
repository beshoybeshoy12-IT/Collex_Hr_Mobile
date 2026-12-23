import { useEffect, useState } from "react";
import { Image, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { unwrap } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { punch } from "@/lib/punch";
import { useUnread } from "@/lib/unread";
import { useApi, useErrorText } from "@/lib/use-api";
import { Badge, C, Card, ErrorBox, F, fmtDate, fmtTime, IconTile, Loading, Notice, Row, SectionTitle, shadow, TAB_BAR_SPACE, Tap, Txt, type IconName } from "@/components/ui";
import { useTheme } from "@/lib/theme";

type Today = {
  date: string;
  is_working_day: boolean;
  holiday: { name: string } | null;
  on_leave: { leave_type_name?: string } | null;
  on_mission: boolean;
  work_from_home: boolean;
  attendance_exempt?: boolean;
  shift: { name: string; start: string; end: string; grace_minutes: number } | null;
  record: { first_check_in: string | null; last_check_out: string | null; status: string } | null;
  checked_in: boolean;
  checked_out: boolean;
  can_check_in: boolean;
  can_check_out: boolean;
};

type Home = {
  today: Today;
  month_summary: Record<string, number>;
  announcements: { id: string; title: string; body: string }[];
  next_holiday: { name: string; date: string } | null;
  celebrations: { type: string; date: string; employee_name: string }[];
  approvals_waiting: { leaves: number; requests: number } | null;
  /** acting employee (القائم بالعمل): whom I act for today; colleagues waiting for my answer */
  acting_for?: { leave: string; name: string; start_date: string; end_date: string }[];
  covering_pending?: number;
};

const GLASS = { backgroundColor: "rgba(255,255,255,0.10)", borderWidth: 1, borderColor: "rgba(255,255,255,0.16)" };

/** Two initials, Arabic or Latin: first and last word of the name. */
const initials = (name = "") => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase();
};

function useNow(ms = 30000) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

export default function HomeScreen() {
  useTheme();
  const { t, lang, rtl } = useI18n();
  const { user, me, deviceStatus } = useAuth();
  const { unread } = useUnread();
  const router = useRouter();
  const errorText = useErrorText();
  const now = useNow();
  const { data, error, loading, refreshing, reload, setData } = useApi<Home>("/me/home/", unwrap);
  const [busy, setBusy] = useState(false);
  const [punchMsg, setPunchMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const today = data?.today;
  const rec = today?.record;
  const action: "check-in" | "check-out" | null = today?.can_check_out ? "check-out" : today?.can_check_in ? "check-in" : null;
  const complete = !!today?.checked_out && !action;

  // worked time: until check-out, or until now while still at work
  const worked = (() => {
    if (!rec?.first_check_in) return null;
    const end = rec.last_check_out && today?.checked_out ? new Date(rec.last_check_out) : now;
    const mins = Math.max(0, Math.round((end.getTime() - new Date(rec.first_check_in).getTime()) / 60000));
    return { h: Math.floor(mins / 60), m: mins % 60 };
  })();

  const doPunch = async () => {
    if (!action || busy) return;
    setBusy(true);
    setPunchMsg(null);
    try {
      const res = await punch(action);
      setData((d) => (d ? { ...d, today: res.today } : d));
      const where = res.punch?.location_name ? ` · ${res.punch.location_name}` : "";
      setPunchMsg({ text: `${t("punchAccepted")} ${fmtTime(res.punch?.timestamp)}${where}`, ok: true });
    } catch (e) {
      setPunchMsg({ text: errorText(e), ok: false });
    } finally {
      setBusy(false);
    }
  };

  const dayNote = (() => {
    if (!today) return null;
    if (today.attendance_exempt) return t("attendanceExempt");
    if (today.holiday) return `${t("holidayToday")}: ${today.holiday.name}`;
    if (today.on_leave) return t("onLeaveToday");
    if (today.on_mission) return t("onMission");
    if (today.work_from_home) return t("workFromHome");
    if (!today.is_working_day) return t("dayOff");
    return null;
  })();

  const name = user?.full_name ?? "";
  const emp = me?.employee;
  const waiting = data?.approvals_waiting ? data.approvals_waiting.leaves + data.approvals_waiting.requests : 0;
  const m = data?.month_summary;

  const punchTitle = busy ? t("locating") : complete ? t("dayCompleteTitle") : action === "check-out" ? t("punchOutTitle") : action === "check-in" ? t("punchInTitle") : t("noPunchToday");
  const punchHint = complete ? t("dayCompleteHint") : action === "check-out" ? t("punchOutHint") : action === "check-in" ? t("punchInHint") : dayNote ?? "";

  const quick: { icon: IconName; label: string; bg: string; color: string; to: string }[] = [
    { icon: "umbrella-outline", label: t("qaLeave"), bg: C.successSoft, color: C.success, to: "/new-leave" },
    { icon: "exit-outline", label: t("qaPermission"), bg: C.warningSoft, color: C.warning, to: "/new-request?type=PERMISSION" },
    { icon: "briefcase-outline", label: t("qaMissions"), bg: C.primarySoft, color: C.primary, to: "/requests?type=MISSION" },
    { icon: "documents-outline", label: t("qaOtherRequests"), bg: C.purpleSoft, color: C.purple, to: "/requests" },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={{ padding: 14, gap: 16, paddingBottom: TAB_BAR_SPACE + 16 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} tintColor={C.primary} colors={[C.primary]} />}
      >
        {/* hero */}
        <LinearGradient colors={[C.heroFrom, C.heroTo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: 34, padding: 18, gap: 16, overflow: "hidden" }, shadow, { shadowOpacity: 0.25 }]}>
          <View style={{ position: "absolute", width: 220, height: 220, borderRadius: 110, backgroundColor: "rgba(255,255,255,0.06)", top: -70, [rtl ? "left" : "right"]: -60 }} />
          <View style={{ position: "absolute", width: 180, height: 180, borderRadius: 90, backgroundColor: "rgba(255,255,255,0.05)", bottom: -60, [rtl ? "right" : "left"]: -50 }} />

          <Row style={{ justifyContent: "space-between" }}>
            <View style={[GLASS, { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 7 }]}>
              <Txt weight="semibold" color="#fff" size={15}>{now.getHours() < 12 ? t("goodMorning") : t("goodEvening")}</Txt>
            </View>
            <Tap onPress={() => router.push("/notifications")} hitSlop={10} scaleTo={0.9} accessibilityRole="button" accessibilityLabel={t("notifications")} style={[GLASS, { width: 44, height: 44, borderRadius: 15, alignItems: "center", justifyContent: "center" }]}>
              <Ionicons name="notifications-outline" size={22} color="#fff" />
              {unread > 0 && <View style={{ position: "absolute", top: 9, right: 10, width: 9, height: 9, borderRadius: 5, backgroundColor: "#ff5a6a", borderWidth: 1.5, borderColor: C.heroTo }} />}
            </Tap>
          </Row>

          <Row gap={14} style={{ alignItems: "flex-start" }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt bold size={24} color="#fff" numberOfLines={2}>{name}</Txt>
              {!!emp?.designation_title && <Txt size={15} color="rgba(255,255,255,0.85)">{emp.designation_title}</Txt>}
              {!!emp?.department_name && <Txt size={13} color="rgba(255,255,255,0.65)">{emp.department_name}</Txt>}
            </View>
            <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: C.avatar, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
              {user?.avatar ? <Image source={{ uri: user.avatar }} style={{ width: 64, height: 64 }} /> : <Txt bold size={22} color={C.avatarText}>{initials(name)}</Txt>}
            </View>
          </Row>

          <View style={[GLASS, { borderRadius: 24, padding: 12, gap: 10 }]}>
            <Row gap={10}>
              <TimeTile label={t("checkInLabel")} value={fmtTime(rec?.first_check_in)} />
              <TimeTile label={t("checkOutLabel")} value={today?.checked_out ? fmtTime(rec?.last_check_out) : "--:--"} />
            </Row>
            <View style={{ backgroundColor: "rgba(255,255,255,0.10)", borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14 }}>
              <Row gap={8} style={{ justifyContent: "center" }}>
                <Ionicons name="time-outline" size={18} color="rgba(255,255,255,0.8)" />
                <Txt color="rgba(255,255,255,0.8)">{t("workedHours")}:</Txt>
                <Txt bold color="#fff">
                  {worked ? `${worked.h} ${t("hoursAnd")} ${worked.m} ${t("minutesWord")}` : "—"}
                </Txt>
              </Row>
            </View>
          </View>

          <Tap onPress={doPunch} disabled={!action || busy} accessibilityRole="button" accessibilityLabel={punchTitle} style={{ backgroundColor: C.card, borderRadius: 24, padding: 14 }}>
            <Row gap={14}>
              <View style={{ width: 56, height: 56, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: action ? (action === "check-out" ? "#be123c" : C.primary) : "#707784" }}>
                <Ionicons name={busy ? "locate" : "finger-print"} size={30} color="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <Txt bold size={18}>{punchTitle}</Txt>
                {!!punchHint && <Txt muted size={13}>{punchHint}</Txt>}
              </View>
              {action && <Ionicons name={rtl ? "chevron-back" : "chevron-forward"} size={22} color={C.text} />}
            </Row>
          </Tap>
        </LinearGradient>

        {punchMsg && <Notice text={punchMsg.text} tone={punchMsg.ok ? "success" : "danger"} icon={punchMsg.ok ? "checkmark-circle" : "alert-circle"} />}
        {deviceStatus === "PENDING" && (
          <Card onPress={() => router.push("/activate-device")} style={{ borderColor: C.warningBorder, backgroundColor: C.warningCard }}>
            <Row>
              <IconTile icon="phone-portrait-outline" bg={C.warningSoft} color={C.warning} size={44} />
              <View style={{ flex: 1 }}>
                <Txt weight="semibold" size={15}>{t("activateDeviceTitle")}</Txt>
                <Txt muted size={12}>{t("activateDeviceCard")}</Txt>
              </View>
              <Ionicons name={rtl ? "chevron-back" : "chevron-forward"} size={18} color={C.muted} />
            </Row>
          </Card>
        )}
        {deviceStatus === "BLOCKED" && <Notice text={t("e_DEVICE_BLOCKED")} tone="danger" icon="ban" />}
        {error && !data && <ErrorBox message={error} onRetry={reload} />}
        {loading && !data && <Loading />}

        {!!data?.covering_pending && (
          <Card onPress={() => router.push("/covering")} style={{ borderColor: C.primary }}>
            <Row>
              <IconTile icon="people-outline" bg={C.primarySoft} color={C.primary} size={44} />
              <Txt weight="semibold" size={15} style={{ flex: 1 }}>{t("coveringAskedHome")}</Txt>
              <Badge tone="accent" label={String(data.covering_pending)} />
            </Row>
          </Card>
        )}
        {data?.acting_for?.map((a) => (
          <Card key={a.leave} onPress={() => router.push("/covering")}>
            <Row>
              <IconTile icon="shield-checkmark-outline" bg={C.primarySoft} color={C.primary} size={44} />
              <View style={{ flex: 1 }}>
                <Txt weight="semibold" size={15}>{t("actingForName").replace("{name}", a.name)}</Txt>
                <Txt muted size={12}>{t("actingUntil").replace("{date}", fmtDate(a.end_date, lang))}</Txt>
              </View>
            </Row>
          </Card>
        ))}
        {waiting > 0 && (
          <Card onPress={() => router.push("/approvals")} style={{ borderColor: C.warningBorder, backgroundColor: C.warningCard }}>
            <Row>
              <IconTile icon="checkmark-done" bg={C.warningSoft} color={C.warning} size={44} />
              <Txt weight="semibold" size={15} style={{ flex: 1 }}>{t("approvalsWaiting")}</Txt>
              <Badge tone="warning" label={String(waiting)} />
            </Row>
          </Card>
        )}

        <SectionTitle>{t("quickActions")}</SectionTitle>
        <View style={{ flexDirection: rtl ? "row-reverse" : "row", flexWrap: "wrap", gap: 12 }}>
          {quick.map((q) => (
            <Card key={q.label} onPress={() => router.push(q.to as never)} style={{ width: "47.5%", paddingVertical: 20, gap: 0 }}>
              <Row gap={12}>
                <IconTile icon={q.icon} bg={q.bg} color={q.color} size={50} />
                <Txt bold size={16} style={{ flex: 1 }}>{q.label}</Txt>
              </Row>
            </Card>
          ))}
        </View>

        {m && (
          <>
            <SectionTitle right={<Pressable onPress={() => router.push("/attendance")}><Txt color={C.primary} weight="semibold">{t("attendance")}</Txt></Pressable>}>{t("thisMonth")}</SectionTitle>
            <Row gap={10}>
              <Stat label={t("presentDays")} value={m.present_days} color={C.success} />
              <Stat label={t("lateDays")} value={m.late_days} color={C.warning} />
              <Stat label={t("absentDays")} value={m.absent_days} color={C.danger} />
              <Stat label={t("workHours")} value={Math.round(m.total_work_hours ?? 0)} color={C.primary} />
            </Row>
          </>
        )}

        {!!data?.announcements?.length && (
          <>
            <SectionTitle>{t("announcements")}</SectionTitle>
            {data.announcements.slice(0, 3).map((a) => (
              <Card key={a.id}>
                <Row gap={12} style={{ alignItems: "flex-start" }}>
                  <IconTile icon="megaphone-outline" size={42} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt bold size={15}>{a.title}</Txt>
                    <Txt muted size={13} numberOfLines={4}>{a.body}</Txt>
                  </View>
                </Row>
              </Card>
            ))}
          </>
        )}

        {(data?.next_holiday || !!data?.celebrations?.length) && (
          <Card style={{ gap: 12 }}>
            {data?.next_holiday && (
              <Row gap={12}>
                <IconTile icon="sunny-outline" size={38} bg={C.warningSoft} color={C.warning} />
                <Txt style={{ flex: 1 }}>{t("nextHoliday")}: {data.next_holiday.name}</Txt>
                <Txt muted size={12}>{fmtDate(data.next_holiday.date, lang)}</Txt>
              </Row>
            )}
            {data?.celebrations?.slice(0, 4).map((c, i) => (
              <Row key={i} gap={12}>
                <IconTile icon={c.type === "birthday" ? "gift-outline" : "ribbon-outline"} size={38} bg={C.pinkSoft} color={C.pink} />
                <Txt style={{ flex: 1 }}>{c.type === "birthday" ? t("birthday") : t("anniversary")}: {c.employee_name}</Txt>
                <Txt muted size={12}>{fmtDate(c.date, lang)}</Txt>
              </Row>
            ))}
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function TimeTile({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: "rgba(255,255,255,0.10)", borderRadius: 18, paddingVertical: 12, paddingHorizontal: 16, gap: 2 }}>
      <Txt size={13} color="rgba(255,255,255,0.75)">{label}</Txt>
      <Txt size={24} color="#fff" style={{ fontFamily: F.bold, letterSpacing: 0.5 }}>{value}</Txt>
    </View>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <Card style={{ flex: 1, padding: 12, alignItems: "center", gap: 0 }}>
      <Txt center bold size={22} color={color}>{String(value ?? 0)}</Txt>
      <Txt center muted size={11}>{label}</Txt>
    </Card>
  );
}
