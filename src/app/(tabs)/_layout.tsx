import { useEffect, useState } from "react";
import { Animated, Pressable, Text, View } from "react-native";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useI18n, type TKey } from "@/lib/i18n";
import { useUnread } from "@/lib/unread";
import { C, F, shadow, type IconName } from "@/components/ui";
import { useTheme } from "@/lib/theme";

type BottomTabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>["tabBar"]>>[0];

const TABS: { name: string; label: TKey; icon: IconName; active: IconName }[] = [
  { name: "index", label: "home", icon: "home-outline", active: "home" },
  { name: "attendance", label: "attendance", icon: "time-outline", active: "time" },
  { name: "leaves", label: "tabLeaves", icon: "umbrella-outline", active: "umbrella" },
  { name: "permissions", label: "tabPermissions", icon: "exit-outline", active: "exit" },
  { name: "account", label: "tabAccount", icon: "person-outline", active: "person" },
];

/**
 * One tab: the active one gets a soft pill behind its icon that grows in (Material 3
 * navigation bar); pressing sinks the icon a little. No boxes, ripples or underlines.
 */
function TabItem({ tab, focused, badge, onPress, onLongPress }: { tab: (typeof TABS)[number]; focused: boolean; badge: number; onPress: () => void; onLongPress: () => void }) {
  const { t, rtl } = useI18n();
  const [on] = useState(() => new Animated.Value(focused ? 1 : 0));
  const [press] = useState(() => new Animated.Value(1));
  useEffect(() => {
    Animated.spring(on, { toValue: focused ? 1 : 0, useNativeDriver: true, speed: 18, bounciness: 6 }).start();
  }, [focused, on]);
  const sink = (v: number) => Animated.spring(press, { toValue: v, useNativeDriver: true, speed: 50, bounciness: v === 1 ? 8 : 0 }).start();
  const label = t(tab.label);
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => sink(0.88)}
      onPressOut={() => sink(1)}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={badge > 0 ? `${label}, ${badge}` : label}
      style={{ flex: 1, alignItems: "center", gap: 4, paddingVertical: 2 }}
    >
      <Animated.View style={{ width: 58, height: 32, alignItems: "center", justifyContent: "center", transform: [{ scale: press }] }}>
        <Animated.View
          pointerEvents="none"
          style={{ position: "absolute", inset: 0, borderRadius: 16, backgroundColor: C.primarySoft, opacity: on, transform: [{ scaleX: on.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }) }] }}
        />
        <Ionicons name={focused ? tab.active : tab.icon} size={22} color={focused ? C.primaryText : C.faint} />
        {badge > 0 && (
          <View style={{ position: "absolute", top: -3, [rtl ? "left" : "right"]: 4, backgroundColor: C.danger, borderRadius: 10, paddingHorizontal: 4, minWidth: 18, height: 18, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: C.card }}>
            <Text style={{ color: "#fff", fontSize: 10, lineHeight: 12, fontFamily: F.bold }}>{badge > 9 ? "+9" : badge}</Text>
          </View>
        )}
      </Animated.View>
      <Text numberOfLines={1} style={{ fontSize: 11.5, fontFamily: focused ? F.bold : F.medium, color: focused ? C.primaryText : C.faint }}>{label}</Text>
    </Pressable>
  );
}

/** Floating tab bar. */
function TabBar({ state, navigation }: BottomTabBarProps) {
  const { rtl } = useI18n();
  const { unread } = useUnread();
  useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: "absolute", left: 14, right: 14, bottom: Math.max(insets.bottom, 10) + 4 }}>
      <View style={[{ flexDirection: rtl ? "row-reverse" : "row", backgroundColor: C.card, borderRadius: 26, borderWidth: 1, borderColor: C.border, paddingVertical: 10, paddingHorizontal: 4 }, shadow, { shadowOpacity: 0.12, elevation: 8 }]}>
        {TABS.map((tab) => {
          const index = state.routes.findIndex((r) => r.name === tab.name);
          const route = state.routes[index];
          const focused = state.index === index;
          return (
            <TabItem
              key={tab.name}
              tab={tab}
              focused={focused}
              badge={tab.name === "index" ? unread : 0}
              onPress={() => {
                const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
              }}
              onLongPress={() => navigation.emit({ type: "tabLongPress", target: route.key })}
            />
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  useTheme();
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, animation: "fade", sceneStyle: { backgroundColor: C.bg } }}>
      {TABS.map((tab) => <Tabs.Screen key={tab.name} name={tab.name} />)}
    </Tabs>
  );
}
