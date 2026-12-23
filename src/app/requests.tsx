import { useRouter, useLocalSearchParams } from "expo-router";
import { list } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { RequestCard, useCancel, type Req } from "@/components/requests";
import { Button, Empty, ErrorBox, Header, Loading, Screen } from "@/components/ui";
import { useTheme } from "@/lib/theme";

/** Requests of one type (`?type=MISSION`), or every request except permissions. */
export default function RequestsList() {
  useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const { type } = useLocalSearchParams<{ type?: string }>();
  const items = useApi<Req[]>(`/me/requests/?page_size=50${type ? `&request_type=${type}` : ""}`, (b) =>
    list<Req>(b).filter((r) => type || r.request_type !== "PERMISSION")
  );
  const cancel = useCancel(items.reload);
  const mission = type === "MISSION";

  return (
    <Screen refreshing={items.refreshing} onRefresh={items.reload}>
      <Header title={mission ? t("missions") : t("otherRequestsTitle")} onBack={() => router.back()} />
      <Button
        title={mission ? t("newMission") : t("newRequest")}
        icon="add-circle-outline"
        onPress={() => router.push(mission ? "/new-request?type=MISSION" : "/new-request")}
      />
      {items.error && <ErrorBox message={items.error} onRetry={items.reload} />}
      {items.loading && !items.data && <Loading />}
      {items.data?.length === 0 && <Empty text={t("nothingHere")} icon={mission ? "briefcase-outline" : "documents-outline"} />}
      {items.data?.map((r) => <RequestCard key={r.id} r={r} onCancel={cancel.ask} />)}
      {cancel.sheet}
    </Screen>
  );
}
