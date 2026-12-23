import { useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { useI18n } from "@/lib/i18n";
import { appliedClock, appliedScheme, C } from "@/lib/theme";
import { currentLang } from "@/lib/i18n";

export { C } from "@/lib/theme";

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

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * The app's one press feedback: the element sinks slightly (a spring scale).
 * Never fades — on Android a half-transparent view lets its elevation shadow show
 * through as a grey box — and never draws a ripple rectangle.
 */
export function Tap({ style, scaleTo = 0.97, children, disabled, onPressIn, onPressOut, ...props }: Omit<PressableProps, "style" | "children"> & { style?: StyleProp<ViewStyle>; scaleTo?: number; children?: React.ReactNode }) {
  const [scale] = useState(() => new Animated.Value(1));
  const to = (value: number) => Animated.spring(scale, { toValue: value, useNativeDriver: true, speed: 50, bounciness: value === 1 ? 6 : 0 }).start();
  return (
    <AnimatedPressable
      {...props}
      disabled={disabled}
      android_disableSound={false}
      onPressIn={(e) => { to(scaleTo); onPressIn?.(e); }}
      onPressOut={(e) => { to(1); onPressOut?.(e); }}
      style={[style, { transform: [{ scale }] }]}
    >
      {children}
    </AnimatedPressable>
  );
}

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
  const { rtl, t } = useI18n();
  return (
    <Row style={{ marginBottom: 2 }} gap={12}>
      {onBack && (
        <Tap onPress={onBack} hitSlop={12} scaleTo={0.9} style={st().iconBtn} accessibilityRole="button" accessibilityLabel={t("back")}>
          <Ionicons name={rtl ? "chevron-forward" : "chevron-back"} size={22} color={C.text} />
        </Tap>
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
      <Tap onPress={onPress} scaleTo={0.98} style={[st().card, style]} accessibilityRole="button">
        {children}
      </Tap>
    );
  return <View style={[st().card, style]}>{children}</View>;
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
    <Tap
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      style={[
        st().button,
        { backgroundColor: bg, borderWidth: variant === "outline" ? 1.5 : 0, borderColor: C.primary, opacity: disabled ? 0.45 : 1 },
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
    </Tap>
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

const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;

/** A password field (`secureTextEntry`, or `password` when it can be shown) never takes Arabic characters. */
export function Input({ password, ...props }: TextInputProps & { ltr?: boolean; password?: boolean }) {
  const { rtl } = useI18n();
  const ltr = props.ltr ?? false;
  const noArabic = password || props.secureTextEntry;
  const onChangeText = noArabic && props.onChangeText
    ? (text: string) => props.onChangeText!(text.replace(ARABIC, ""))
    : props.onChangeText;
  return (
    <TextInput
      placeholderTextColor={C.faint}
      {...props}
      onChangeText={onChangeText}
      style={[
        st().input,
        { fontFamily: F.regular, textAlign: ltr ? "left" : rtl ? "right" : "left", writingDirection: ltr ? "ltr" : rtl ? "rtl" : "ltr" },
        props.multiline && { minHeight: 96, textAlignVertical: "top" },
        props.style,
      ]}
    />
  );
}

export type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "accent";
/** [background, foreground] of a tone in the current theme. */
export const toneColors = (t: Tone): [string, string] =>
  ({
    neutral: [C.neutralSoft, C.neutral],
    success: [C.successSoft, C.successText],
    warning: [C.warningSoft, C.warningText],
    danger: [C.dangerSoft, C.dangerText],
    info: [C.infoSoft, C.infoText],
    accent: [C.primarySoft, C.primaryText],
  })[t] as [string, string];

export function Badge({ label, tone = "neutral" }: { label: string; tone?: Tone }) {
  const [bg, fg] = toneColors(tone);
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
      <IconTile icon={icon} size={64} bg={C.neutralSoft} color={C.faint} />
      <Txt muted center>{text}</Txt>
    </View>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useI18n();
  return (
    <Card style={{ borderColor: C.dangerBorder, backgroundColor: C.dangerSoft, gap: 10 }}>
      <Row>
        <Ionicons name="alert-circle" size={20} color={C.danger} />
        <Txt style={{ flex: 1 }} color={C.dangerText}>{message}</Txt>
      </Row>
      {onRetry && <Button title={t("retry")} variant="outline" onPress={onRetry} />}
    </Card>
  );
}

export function Notice({ text, tone = "info", icon = "information-circle" }: { text: string; tone?: Tone; icon?: IconName }) {
  const [bg, fg] = toneColors(tone);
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
    <Row gap={6} style={{ backgroundColor: C.track, borderRadius: 16, padding: 4 }}>
      {options.map((o) => (
        <Tap key={o.value} onPress={() => onChange(o.value)} scaleTo={0.96} accessibilityRole="tab" accessibilityState={{ selected: value === o.value }}
          style={[{ flex: 1, paddingVertical: 10, borderRadius: 12 }, value === o.value && { backgroundColor: C.card, borderWidth: 1, borderColor: C.border }]}>
          <Text style={{ color: value === o.value ? C.primary : C.muted, textAlign: "center", fontFamily: value === o.value ? F.bold : F.semibold }}>{o.label}</Text>
        </Tap>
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
      <Tap onPress={() => setOpen(true)} scaleTo={0.985} style={[st().input, open && { borderColor: C.primary }]} accessibilityRole="combobox">
        <Row>
          <Txt style={{ flex: 1 }} color={current ? C.text : C.faint}>{current?.label ?? placeholder ?? t("pick")}</Txt>
          <Ionicons name="chevron-down" size={18} color={C.muted} />
        </Row>
      </Tap>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={st().backdrop} onPress={() => setOpen(false)}>
          <Pressable style={st().sheet}>
            <View style={st().grabber} />
            <ScrollView style={{ maxHeight: 440 }}>
              {options.map((o) => (
                <Pressable key={o.value} onPress={() => { onChange(o.value); setOpen(false); }} style={({ pressed }) => [st().option, (pressed || o.value === value) && { backgroundColor: C.primarySoft }]}>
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
      <Pressable style={st().backdrop} onPress={onClose}>
        <Pressable style={[st().sheet, { padding: 18, gap: 12 }]}>
          <View style={st().grabber} />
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
      is24Hour: appliedClock() === "24h",
      onChange: (event, date) => {
        if (event.type === "set" && date) onChange(mode === "date" ? isoDate(date) : hhmm(date));
      },
    });
  };
  return (
    <Tap onPress={open} scaleTo={0.985} style={st().input} accessibilityRole="button">
      <Row>
        <Txt style={{ flex: 1 }} color={value ? C.text : C.faint}>{(mode === "time" && value ? fmtTime(value) : value) || placeholder || "—"}</Txt>
        <Ionicons name={mode === "date" ? "calendar-outline" : "time-outline"} size={18} color={C.primary} />
      </Row>
    </Tap>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable onPress={() => onChange(!value)} hitSlop={6} accessibilityRole="checkbox" accessibilityState={{ checked: value }}>
      <Row gap={10}>
        <View style={{ width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: value ? C.primary : C.faint, backgroundColor: value ? C.primary : "transparent", alignItems: "center", justifyContent: "center" }}>
          {value && <Ionicons name="checkmark" size={15} color="#fff" />}
        </View>
        <Txt style={{ flex: 1 }}>{label}</Txt>
      </Row>
    </Pressable>
  );
}

export function ListItem({ icon, title, subtitle, right, onPress, tone, iconColor }: { icon?: IconName; title: string; subtitle?: string; right?: React.ReactNode; onPress?: () => void; tone?: string; iconColor?: string }) {
  const { rtl } = useI18n();
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? "button" : undefined} style={({ pressed }) => [st().listItem, pressed && { backgroundColor: C.cardAlt }]}>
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
    const day = d.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
    return withTime ? `${day} ${clockTime(d.getHours(), d.getMinutes())}` : day;
  } catch {
    return withTime ? `${isoDate(d)} ${clockTime(d.getHours(), d.getMinutes())}` : isoDate(d);
  }
}

/** Hours and minutes on the company's clock: 14:30, or 2:30 م / 2:30 PM. */
export function clockTime(hours: number, minutes: number) {
  const mm = pad(minutes);
  if (appliedClock() === "24h") return `${pad(hours)}:${mm}`;
  const pm = hours >= 12;
  const suffix = currentLang() === "ar" ? (pm ? "م" : "ص") : pm ? "PM" : "AM";
  return `${hours % 12 || 12}:${mm} ${suffix}`;
}

/** A timestamp, or a bare "HH:MM[:SS]" time, on the company's clock. */
export function fmtTime(value: string | null | undefined) {
  if (!value) return "--:--";
  const bare = /^(\d{1,2}):(\d{2})/.exec(value);
  if (bare) return clockTime(Number(bare[1]), Number(bare[2]));
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : clockTime(d.getHours(), d.getMinutes());
}

export const money = (v: string | number | null | undefined) =>
  v === null || v === undefined || v === "" ? "—" : Number(v).toLocaleString("en-US", { maximumFractionDigits: 2 });

const makeStyles = () => StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 22, padding: 16, borderWidth: 1, borderColor: C.border, gap: 8, ...shadow, shadowOpacity: 0.05 },
  button: { height: 52, borderRadius: 16, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  input: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 14, paddingHorizontal: 14, minHeight: 50, paddingVertical: 12, color: C.text, fontSize: 15, justifyContent: "center" },
  iconBtn: { width: 42, height: 42, borderRadius: 14, backgroundColor: C.card, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: C.border },
  backdrop: { flex: 1, backgroundColor: C.backdrop, justifyContent: "flex-end" },
  sheet: { backgroundColor: C.card, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 10, paddingBottom: 28 },
  grabber: { width: 44, height: 5, borderRadius: 3, backgroundColor: C.border, alignSelf: "center", marginBottom: 6 },
  option: { paddingVertical: 14, paddingHorizontal: 14, borderRadius: 14 },
  listItem: { paddingVertical: 10, paddingHorizontal: 10, borderRadius: 16 },
});

/** Styles built from the palette, rebuilt when the theme switches. */
let cached: { scheme: string; styles: ReturnType<typeof makeStyles> } | null = null;
const st = () => {
  if (cached?.scheme !== appliedScheme()) cached = { scheme: appliedScheme(), styles: makeStyles() };
  return cached.styles;
};
