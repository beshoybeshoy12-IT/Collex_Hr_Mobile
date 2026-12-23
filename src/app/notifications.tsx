import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api, list } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useUnread } from "@/lib/unread";
import { useApi } from "@/lib/use-api";
import { C, Card, Empty, ErrorBox, fmtDate, Header, Loading, Row, Screen, Txt, type IconName } from "@/components/ui";
import { useTheme } from "@/lib/theme";

type Notification = { id: string; title: string; message: string; category: string; is_read: boolean; data: Record<string, string>; created_at: string };

const ICONS: Record<string, IconName> = {
  LEAVE: "umbrella-outline", REQUEST: "document-text-outline", ATTENDANCE: "time-outline", PAYROLL: "wallet-outline",
  ANNOUNCEMENT: "megaphone-outline", DOCUMENT: "folder-outline", DEVICE: "phone-portrait-outline", PERFORMANCE: "star-outline",
  CELEBRATION: "gift-outline", ASSET: "cube-outline", SYSTEM: "information-circle-outline",
};

/** In-app route for a notification's deep link (`data.type`); the web `link` is never used. */
function target(n: Notification): string | null {
  switch (n.data?.type) {
    case "leave_request":
      return n.data.action === "approve" ? "/approvals" : "/leaves";
    case "leave_substitute":
      return "/covering";
    case "hr_request":
      return n.data.action === "approve" ? "/approvals" : n.data.request_type === "PERMISSION" ? "/permissions" : "/requests";
    case "payslip":
      return "/payslips";
    case "attendance":
      return "/attendance";
    case "check_in_reminder":
    case "birthday":
    case "anniversary":
      return "/";
    case "device":
      return "/devices";
    case "employee_action":
      return "/actions";
    default:
      return null;
  }
}

export default function NotificationsScreen() {
  useTheme();
  const { t, lang } = useI18n();
  const router = useRouter();
  const { refresh: refreshUnread, clear } = useUnread();
  const { data, error, loading, refreshing, reload, setData } = useApi<Notification[]>("/notifications/?page_size=50", (b) => list<Notification>(b));

  const open = (n: Notification) => {
    if (!n.is_read) {
      setData((d) => d?.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)) ?? d);
      api(`/notifications/${n.id}/mark-read/`, { method: "POST", body: {} }).then(refreshUnread).catch(() => {});
    }
    const to = target(n);
    if (to) router.push(to as never);
  };

  const unread = data?.some((n) => !n.is_read);

  return (
    <Screen refreshing={refreshing} onRefresh={reload}>
      <Header
        title={t("notifications")}
        onBack={() => router.back()}
        right={unread ? (
          <Pressable
            hitSlop={8}
            onPress={() => {
              setData((d) => d?.map((x) => ({ ...x, is_read: true })) ?? d);
              clear();
              api("/notifications/mark-all-read/", { method: "POST", body: {} }).catch(() => {});
            }}
          >
            <Txt color={C.primary} weight="semibold" size={13}>{t("markAllRead")}</Txt>
          </Pressable>
        ) : undefined}
      />
      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data && <Loading />}
      {data?.length === 0 && <Empty text={t("noNotifications")} icon="notifications-off-outline" />}
      {data?.map((n) => (
        <Card key={n.id} onPress={() => open(n)} style={{ paddingVertical: 12, borderColor: n.is_read ? C.border : C.unreadBorder, backgroundColor: n.is_read ? C.card : C.unreadBg }}>
          <Row gap={12} style={{ alignItems: "flex-start" }}>
            <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: C.primarySoft, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name={ICONS[n.category] ?? "notifications-outline"} size={20} color={C.primary} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Row>
                <Txt bold style={{ flex: 1 }}>{n.title}</Txt>
                {!n.is_read && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: C.primary }} />}
              </Row>
              <Txt muted size={13}>{n.message}</Txt>
              <Txt size={11} style={{ color: C.faint }}>{fmtDate(n.created_at, lang, true)}</Txt>
            </View>
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
