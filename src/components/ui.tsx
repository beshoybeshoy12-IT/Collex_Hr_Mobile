import { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { useI18n } from "@/lib/i18n";

/** Light app on a soft blue-grey ground; the brand blue carries the hero and primary actions. */
export const C = {
  bg: "#f3f5fb",
  card: "#ffffff",
  cardAlt: "#f1f4fa",
  border: "#e4e8f2",
  text: "#0f1b3d",
  muted: "#5b6785",
  faint: "#94a0bb",
  primary: "#1f4fd1",
  primaryDark: "#132f7a",
  primarySoft: "#e8eefc",
  primaryText: "#1f4fd1",
  heroFrom: "#13265f",
  heroTo: "#2357d6",
  success: "#12a36b",
  successSoft: "#e3f6ee",
  warning: "#e38a0c",
  warningSoft: "#fdf1de",
  danger: "#dc3545",
  dangerSoft: "#fde7ea",
  info: "#0d8bd6",
  infoSoft: "#e2f2fc",
  // kept for screens written against the first palette
  accent: "#1f4fd1",
  accentSoft: "#e8eefc",
  accentText: "#1f4fd1",
};

export const F = {
  regular: "IBMPlexSansArabic_400Regular",
  medium: "IBMPlexSansArabic_500Medium",
  semibold: "IBMPlexSansArabic_600SemiBold",
  bold: "IBMPlexSansArabic_700Bold",
};

export const shadow = {
  shadowColor: "#1b2b5c",
  shadowOpacity: 0.08,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 8 },
  elevation: 3,
} as const;

export type IconName = keyof typeof Ionicons.glyphMap;

/** Space tab screens leave under their content for the floating tab bar. */
export const TAB_BAR_SPACE = 110;
type Weight = "regular" | "medium" | "semibold" | "bold";

/** Text in the app font, aligned to the reading direction. */
export function Txt({ style, muted, bold, weight, size = 14, center, color, ...props }: TextProps & { muted?: boolean; bold?: boolean; weight?: Weight; size?: number; center?: boolean; color?: string }) {
  const { rtl } = useI18n();
  return (
    <Text
      {...props}
      style={[
        {
          color: color ?? (muted ? C.muted : C.text),
          fontSize: size,
          fontFamily: F[weight ?? (bold ? "bold" : "regular")],
          textAlign: center ? "center" : rtl ? "right" : "left",
          writingDirection: rtl ? "rtl" : "ltr",
        },
        style,
      ]}
    />
  );
}

/** Lays children in the reading direction. */
export function Row({ children, style, gap = 8 }: { children: React.ReactNode; style?: ViewStyle | ViewStyle[]; gap?: number }) {
  const { rtl } = useI18n();
  return <View style={[{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap }, style]}>{children}</View>;
}

export function Screen({ children, refreshing, onRefresh, scroll = true, padded = true, bottomInset = 0 }: { children: React.ReactNode; refreshing?: boolean; onRefresh?: () => void; scroll?: boolean; padded?: boolean; bottomInset?: number }) {
  const content = padded ? { padding: 16, gap: 14, paddingBottom: 32 + bottomInset } : { paddingBottom: bottomInset };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={["top", "left", "right"]}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={C.primary} colors={[C.primary]} /> : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, content]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Header({ title, subtitle, onBack, right }: { title: string; subtitle?: string; onBack?: () => void; right?: React.ReactNode }) {
  const { rtl } = useI18n();
  return (
    <Row style={{ marginBottom: 2 }} gap={12}>
      {onBack && (
        <Pressable onPress={onBack} hitSlop={12} style={s.iconBtn}>
          <Ionicons name={rtl ? "chevron-forward" : "chevron-back"} size={22} color={C.text} />
        </Pressable>
      )}
      <View style={{ flex: 1 }}>
        <Txt size={22} bold>{title}</Txt>
        {subtitle ? <Txt muted size={13}>{subtitle}</Txt> : null}
      </View>
      {right}
    </Row>
  );
}

/** Big page title used on the tabs ("الإجازات", "الحضور"…). */
export function PageTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <Row style={{ marginTop: 4, marginBottom: 2 }}>
      <View style={{ flex: 1 }}>
        <Txt size={26} bold>{title}</Txt>
        {subtitle ? <Txt muted size={13}>{subtitle}</Txt> : null}
      </View>
      {right}
    </Row>
  );
}

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: ViewStyle | ViewStyle[]; onPress?: () => void }) {
  if (onPress)
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [s.card, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }, style]}>
        {children}
      </Pressable>
    );
  return <View style={[s.card, style]}>{children}</View>;
}

export function SectionTitle({ children, right }: { children: string; right?: React.ReactNode }) {
  return (
    <Row style={{ marginTop: 8 }}>
      <Txt bold size={20} style={{ flex: 1 }}>{children}</Txt>
      {right}
    </Row>
  );
}

type Variant = "primary" | "outline" | "danger" | "success" | "ghost" | "soft";

export function Button({ title, onPress, variant = "primary", loading, disabled, icon, style }: { title: string; onPress: () => void; variant?: Variant; loading?: boolean; disabled?: boolean; icon?: IconName; style?: ViewStyle }) {
  const bg = { primary: C.primary, outline: "transparent", danger: C.danger, success: C.success, ghost: "transparent", soft: C.primarySoft }[variant];
  const fg = variant === "outline" || variant === "ghost" || variant === "soft" ? C.primary : "#fff";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.button,
        { backgroundColor: bg, borderWidth: variant === "outline" ? 1.5 : 0, borderColor: C.primary, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        variant === "primary" && !disabled ? { shadowColor: C.primary, shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 4 } : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Row gap={8} style={{ justifyContent: "center" }}>
          {icon && <Ionicons name={icon} size={19} color={fg} />}
          <Text style={{ color: fg, fontFamily: F.bold, fontSize: 15 }}>{title}</Text>
        </Row>
      )}
    </Pressable>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Txt size={13} weight="semibold" color={C.muted}>{label}</Txt>
      {children}
      {hint ? <Txt size={12} color={C.faint}>{hint}</Txt> : null}
    </View>
  );
}

export function Input(props: TextInputProps & { ltr?: boolean }) {
  const { rtl } = useI18n();
  const ltr = props.ltr ?? false;
  return (
    <TextInput
      placeholderTextColor={C.faint}
      {...props}
      style={[
        s.input,
        { fontFamily: F.regular, textAlign: ltr ? "left" : rtl ? "right" : "left", writingDirection: ltr ? "ltr" : rtl ? "rtl" : "ltr" },
        props.multiline && { minHeight: 96, textAlignVertical: "top" },
        props.style,
      ]}
    />
  );
}

export type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "accent";
const TONES: Record<Tone, [string, string]> = {
  neutral: ["#eef1f7", "#56627f"],
  success: [C.successSoft, "#0b7f52"],
  warning: [C.warningSoft, "#b26a00"],
  danger: [C.dangerSoft, "#b42330"],
  info: [C.infoSoft, "#0a6ea9"],
  accent: [C.primarySoft, C.primary],
};

export function Badge({ label, tone = "neutral" }: { label: string; tone?: Tone }) {
  const [bg, fg] = TONES[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, alignSelf: "flex-start" }}>
      <Text style={{ color: fg, fontSize: 12, fontFamily: F.semibold }}>{label}</Text>
    </View>
  );
}

export const STATUS_TONE: Record<string, Tone> = {
  PRESENT: "success", LATE: "warning", ABSENT: "danger", HALF_DAY: "warning", ON_LEAVE: "info", ON_MISSION: "info",
  HOLIDAY: "accent", WEEKEND: "neutral", PENDING: "warning", MANAGER_APPROVED: "info", APPROVED: "success",
  REJECTED: "danger", CANCELLED: "neutral", BLOCKED: "danger", OPEN: "warning", CLOSED: "info", PAID: "success",
};

/** Rounded icon tile ("إجراءات سريعة", list rows). */
export function IconTile({ icon, bg = C.primarySoft, color = C.primary, size = 48 }: { icon: IconName; bg?: string; color?: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: bg, alignItems: "center", justifyContent: "center" }}>
      <Ionicons name={icon} size={size * 0.46} color={color} />
    </View>
  );
}

export function Loading() {
  return (
    <View style={{ padding: 40, alignItems: "center" }}>
      <ActivityIndicator color={C.primary} size="large" />
    </View>
  );
}

export function Empty({ text, icon = "file-tray-outline" }: { text: string; icon?: IconName }) {
  return (
    <View style={{ padding: 36, alignItems: "center", gap: 12 }}>
      <IconTile icon={icon} size={64} bg="#eef1f7" color={C.faint} />
      <Txt muted center>{text}</Txt>
    </View>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useI18n();
  return (
    <Card style={{ borderColor: "#f6c7ce", backgroundColor: C.dangerSoft, gap: 10 }}>
      <Row>
        <Ionicons name="alert-circle" size={20} color={C.danger} />
        <Txt style={{ flex: 1 }} color="#9f1d2a">{message}</Txt>
      </Row>
      {onRetry && <Button title={t("retry")} variant="outline" onPress={onRetry} />}
    </Card>
  );
}

export function Notice({ text, tone = "info", icon = "information-circle" }: { text: string; tone?: Tone; icon?: IconName }) {
  const [bg, fg] = TONES[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: 16, padding: 12 }}>
      <Row>
        <Ionicons name={icon} size={18} color={fg} />
        <Txt style={{ flex: 1 }} color={fg} size={13}>{text}</Txt>
      </Row>
    </View>
  );
}

/** Tabs inside a screen. */
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <Row gap={6} style={{ backgroundColor: "#e9edf6", borderRadius: 16, padding: 4 }}>
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onChange(o.value)} style={[{ flex: 1, paddingVertical: 10, borderRadius: 12 }, value === o.value && { backgroundColor: C.card, ...shadow, shadowOpacity: 0.06 }]}>
          <Text style={{ color: value === o.value ? C.primary : C.muted, textAlign: "center", fontFamily: F.semibold }}>{o.label}</Text>
        </Pressable>
      ))}
    </Row>
  );
}

/** A select as a bottom sheet list. */
export function Picker<T extends string>({ value, options, onChange, placeholder }: { value: T | ""; options: { value: T; label: string }[]; onChange: (v: T) => void; placeholder?: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={s.input}>
        <Row>
          <Txt style={{ flex: 1 }} color={current ? C.text : C.faint}>{current?.label ?? placeholder ?? t("pick")}</Txt>
          <Ionicons name="chevron-down" size={18} color={C.muted} />
        </Row>
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={s.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={s.sheet}>
            <View style={s.grabber} />
            <ScrollView style={{ maxHeight: 440 }}>
              {options.map((o) => (
                <Pressable key={o.value} onPress={() => { onChange(o.value); setOpen(false); }} style={({ pressed }) => [s.option, (pressed || o.value === value) && { backgroundColor: C.primarySoft }]}>
                  <Row>
                    <Txt style={{ flex: 1 }} weight={o.value === value ? "semibold" : "regular"} color={o.value === value ? C.primary : C.text}>{o.label}</Txt>
                    {o.value === value && <Ionicons name="checkmark-circle" size={20} color={C.primary} />}
                  </Row>
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

/** A bottom sheet with arbitrary content (confirmations, details). */
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose}>
        <Pressable style={[s.sheet, { padding: 18, gap: 12 }]}>
          <View style={s.grabber} />
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** Date / time field using the native Android picker. Value: "YYYY-MM-DD" or "HH:MM". */
export function DateField({ value, onChange, mode = "date", placeholder }: { value: string; onChange: (v: string) => void; mode?: "date" | "time"; placeholder?: string }) {
  const open = () => {
    const now = new Date();
    let current = now;
    if (value && mode === "date") current = new Date(`${value}T12:00:00`);
    if (value && mode === "time") {
      const [h, m] = value.split(":").map(Number);
      current = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
    }
    DateTimePickerAndroid.open({
      value: current,
      mode,
      is24Hour: true,
      onChange: (event, date) => {
        if (event.type === "set" && date) onChange(mode === "date" ? isoDate(date) : hhmm(date));
      },
    });
  };
  return (
    <Pressable onPress={open} style={s.input}>
      <Row>
        <Txt style={{ flex: 1 }} color={value ? C.text : C.faint}>{value || placeholder || "—"}</Txt>
        <Ionicons name={mode === "date" ? "calendar-outline" : "time-outline"} size={18} color={C.primary} />
      </Row>
    </Pressable>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable onPress={() => onChange(!value)}>
      <Row>
        <Ionicons name={value ? "checkbox" : "square-outline"} size={22} color={value ? C.primary : C.faint} />
        <Txt>{label}</Txt>
      </Row>
    </Pressable>
  );
}

export function ListItem({ icon, title, subtitle, right, onPress, tone, iconColor }: { icon?: IconName; title: string; subtitle?: string; right?: React.ReactNode; onPress?: () => void; tone?: string; iconColor?: string }) {
  const { rtl } = useI18n();
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [s.listItem, pressed && { backgroundColor: C.cardAlt }]}>
      <Row gap={12}>
        {icon && <IconTile icon={icon} size={42} bg={tone ?? C.primarySoft} color={iconColor ?? C.primary} />}
        <View style={{ flex: 1 }}>
          <Txt weight="semibold" size={15}>{title}</Txt>
          {subtitle ? <Txt muted size={12}>{subtitle}</Txt> : null}
        </View>
        {right ?? (onPress ? <Ionicons name={rtl ? "chevron-back" : "chevron-forward"} size={18} color={C.faint} /> : null)}
      </Row>
    </Pressable>
  );
}

/** Western digits, short month, in the app language. */
export function fmtDate(value: string | null | undefined, lang: string, withTime = false) {
  if (!value) return "—";
  const d = value.length <= 10 ? new Date(`${value}T12:00:00`) : new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const locale = lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB";
  try {
    return d.toLocaleString(locale, { day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) });
  } catch {
    return withTime ? `${isoDate(d)} ${hhmm(d)}` : isoDate(d);
  }
}

export function fmtTime(value: string | null | undefined) {
  if (!value) return "--:--";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : hhmm(d);
}

export const money = (v: string | number | null | undefined) =>
  v === null || v === undefined || v === "" ? "—" : Number(v).toLocaleString("en-US", { maximumFractionDigits: 2 });

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 22, padding: 16, borderWidth: 1, borderColor: C.border, gap: 8, ...shadow, shadowOpacity: 0.05 },
  button: { height: 52, borderRadius: 16, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  input: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 14, paddingHorizontal: 14, minHeight: 50, paddingVertical: 12, color: C.text, fontSize: 15, justifyContent: "center" },
  iconBtn: { width: 42, height: 42, borderRadius: 14, backgroundColor: C.card, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: C.border },
  backdrop: { flex: 1, backgroundColor: "rgba(10,20,50,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: C.card, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 10, paddingBottom: 28 },
  grabber: { width: 44, height: 5, borderRadius: 3, backgroundColor: C.border, alignSelf: "center", marginBottom: 6 },
  option: { paddingVertical: 14, paddingHorizontal: 14, borderRadius: 14 },
  listItem: { paddingVertical: 10, paddingHorizontal: 10, borderRadius: 16 },
});
