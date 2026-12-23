import { useRouter } from "expo-router";
import { list } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { RequestCard, useCancel, type Req } from "@/components/requests";
import { Button, Empty, ErrorBox, Loading, PageTitle, Screen, SectionTitle, TAB_BAR_SPACE } from "@/components/ui";
import { useTheme } from "@/lib/theme";

export default function PermissionsScreen() {
  useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const items = useApi<Req[]>("/me/requests/?request_type=PERMISSION&page_size=50", (b) => list<Req>(b));
  const cancel = useCancel(items.reload);

  return (
    <Screen refreshing={items.refreshing} onRefresh={items.reload} bottomInset={TAB_BAR_SPACE}>
      <PageTitle title={t("tabPermissions")} subtitle={t("permissionsHint")} />
      <Button title={t("newPermission")} icon="add-circle-outline" onPress={() => router.push("/new-request?type=PERMISSION")} />
      <SectionTitle>{t("myPermissions")}</SectionTitle>
      {items.error && <ErrorBox message={items.error} onRetry={items.reload} />}
      {items.loading && !items.data && <Loading />}
      {items.data?.length === 0 && <Empty text={t("nothingHere")} icon="exit-outline" />}
      {items.data?.map((r) => <RequestCard key={r.id} r={r} onCancel={cancel.ask} />)}
      {cancel.sheet}
    </Screen>
  );
}
