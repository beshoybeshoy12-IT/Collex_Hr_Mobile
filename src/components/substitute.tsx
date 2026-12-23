import { useEffect, useState } from "react";
import { api, unwrap } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useErrorText } from "@/lib/use-api";
import { Button, Field, Notice, Picker, Sheet, Txt } from "./ui";

type Candidate = {
  id: string; full_name: string; employee_code: string; designation_title: string | null;
  same_unit: boolean; is_manager: boolean; busy: "on_leave" | "acting" | null;
};

/** The colleague who covers the work during the leave (القائم بالعمل); busy colleagues can't be picked. */
export function SubstituteField({ start, end, value, onChange, required }: {
  start: string; end: string; value: string; onChange: (v: string) => void; required?: boolean;
}) {
  const { t } = useI18n();
  const [people, setPeople] = useState<Candidate[] | null>(null);
  useEffect(() => {
    if (!start) { setPeople(null); return; }
    let live = true;
    api(`/leaves/requests/substitutes/?start_date=${start}&end_date=${end || start}`)
      .then((b) => live && setPeople(unwrap<Candidate[]>(b) ?? []))
      .catch(() => live && setPeople([]));
    return () => { live = false; };
  }, [start, end]);
  // a pick that became busy for the new dates is dropped
  useEffect(() => {
    if (value && people && people.find((p) => p.id === value)?.busy) onChange("");
  }, [people, value, onChange]);

  const free = (people ?? []).filter((p) => !p.busy);
  const busy = (people ?? []).filter((p) => p.busy);
  const options = [
    ...(required ? [] : [{ value: "", label: t("substituteNoOne") }]),
    ...free.map((p) => ({
      value: p.id,
      label: `${p.full_name}${p.designation_title ? ` — ${p.designation_title}` : ""}${p.is_manager ? ` (${t("substituteManager")})` : ""}`,
    })),
  ];
  const hint = !start ? t("substitutePickDatesFirst")
    : people && !free.length ? t("substituteNone")
    : busy.length ? `${t("substituteHint")} ${t("substituteBusyCount").replace("{n}", String(busy.length))}`
    : t("substituteHint");
  return (
    <Field label={required ? `${t("substitute")} *` : t("substitute")} hint={hint}>
      <Picker value={value} onChange={onChange} options={options} placeholder={required ? t("pick") : t("substituteNoOne")} />
    </Field>
  );
}

/** After a decline (or before one is named): choose another acting employee for a request. */
export function ChangeSubstituteSheet({ leave, onClose, onDone }: {
  leave: { id: string; start_date: string; end_date: string; substitute?: string | null; requires_substitute?: boolean } | null;
  onClose: () => void; onDone: () => void;
}) {
  const { t } = useI18n();
  const errorText = useErrorText();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { setValue(""); setError(null); }, [leave?.id]);
  return (
    <Sheet visible={!!leave} onClose={onClose}>
      <Txt bold size={18}>{t("changeSubstitute")}</Txt>
      {error && <Notice text={error} tone="danger" icon="alert-circle" />}
      {leave && <SubstituteField start={leave.start_date} end={leave.end_date} value={value} onChange={setValue} required />}
      <Button title={t("send")} icon="send" loading={busy} disabled={!value} onPress={async () => {
        if (!leave) return;
        setBusy(true);
        setError(null);
        try {
          await api(`/me/leaves/${leave.id}/substitute/`, { method: "POST", body: { substitute: value } });
          onDone();
          onClose();
        } catch (e) {
          setError(errorText(e));
        } finally {
          setBusy(false);
        }
      }} />
      <Button title={t("cancel")} variant="ghost" onPress={onClose} />
    </Sheet>
  );
}
