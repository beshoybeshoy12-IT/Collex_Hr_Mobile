import { useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { list, unwrap } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { LeaveCard, useCancel, type Leave } from "@/components/requests";
import { Button, C, Card, Empty, ErrorBox, Loading, PageTitle, Row, Screen, SectionTitle, TAB_BAR_SPACE, Txt } from "@/components/ui";
import { useTheme } from "@/lib/theme";
import { ChangeSubstituteSheet } from "@/components/substitute";

type Balance = { id: string; leave_type_name: string; total_allocated: string; total_used: string; total_remaining: string; pending_days: number | string };

const bar = (i: number) => [C.success, C.primary, C.warning, C.purple, C.info, C.pink][i % 6];

export default function LeavesScreen() {
  useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const balances = useApi<Balance[]>(`/me/leave-balances/?year=${new Date().getFullYear()}`, (b) => unwrap<Balance[]>(b) ?? []);
  const leaves = useApi<Leave[]>("/me/leaves/?page_size=50", (b) => list<Leave>(b));
  const cancel = useCancel(() => { leaves.reload(); balances.reload(); });
  const [changing, setChanging] = useState<Leave | null>(null);

  return (
    <Screen refreshing={leaves.refreshing} onRefresh={() => { leaves.reload(); balances.reload(); }} bottomInset={TAB_BAR_SPACE}>
      <PageTitle title={t("tabLeaves")} />
      <Button title={t("newLeave")} icon="add-circle-outline" onPress={() => router.push("/new-leave")} />

      {balances.error && <ErrorBox message={balances.error} onRetry={balances.reload} />}
      {!!balances.data?.length && (
        <>
          <SectionTitle>{t("leaveBalances")}</SectionTitle>
          <View style={{ gap: 10 }}>
            {balances.data.filter((b) => Number(b.total_allocated) > 0).map((b, i) => {
              const total = Number(b.total_allocated);
              const left = Number(b.total_remaining);
              const pending = Number(b.pending_days || 0);
              const color = bar(i);
              return (
                <Card key={b.id} style={{ gap: 10 }}>
                  <Row>
                    <Txt bold size={15} style={{ flex: 1 }}>{b.leave_type_name}</Txt>
                    <Txt bold size={20} color={color}>{String(left)}</Txt>
                    <Txt muted size={12}>/ {total} {t("days")}</Txt>
                  </Row>
                  <View style={{ height: 8, borderRadius: 4, backgroundColor: C.track, overflow: "hidden" }}>
                    <View style={{ width: `${Math.max(0, Math.min(1, left / total)) * 100}%`, height: 8, borderRadius: 4, backgroundColor: color, alignSelf: "flex-end" }} />
                  </View>
                  <Row gap={14}>
                    <Txt muted size={12}>{t("used")}: {Number(b.total_used)}</Txt>
                    {pending > 0 && <Txt size={12} color={C.warningText}>{t("pendingDays")}: {pending}</Txt>}
                  </Row>
                </Card>
              );
            })}
          </View>
        </>
      )}

      <SectionTitle>{t("myLeaves")}</SectionTitle>
      {leaves.error && <ErrorBox message={leaves.error} onRetry={leaves.reload} />}
      {leaves.loading && !leaves.data && <Loading />}
      {leaves.data?.length === 0 && <Empty text={t("nothingHere")} icon="umbrella-outline" />}
      {leaves.data?.map((l) => <LeaveCard key={l.id} l={l} onCancel={cancel.ask} onChangeSubstitute={setChanging} />)}
      {cancel.sheet}
      <ChangeSubstituteSheet leave={changing} onClose={() => setChanging(null)} onDone={leaves.reload} />
    </Screen>
  );
}
