import { Pressable, Text, View } from "react-native";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useI18n, type TKey } from "@/lib/i18n";
import { useUnread } from "@/lib/unread";
import { C, F, shadow, type IconName } from "@/components/ui";

type BottomTabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>["tabBar"]>>[0];

const TABS: { name: string; label: TKey; icon: IconName; active: IconName }[] = [
  { name: "index", label: "home", icon: "home-outline", active: "home" },
  { name: "attendance", label: "attendance", icon: "time-outline", active: "time" },
  { name: "leaves", label: "tabLeaves", icon: "umbrella-outline", active: "umbrella" },
  { name: "permissions", label: "tabPermissions", icon: "exit-outline", active: "exit" },
  { name: "account", label: "tabAccount", icon: "person-outline", active: "person" },
];

/** Floating white tab bar; the active tab gets a blue icon in a soft circle and an underline. */
function TabBar({ state, navigation }: BottomTabBarProps) {
  const { t, rtl } = useI18n();
  const { unread } = useUnread();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: "absolute", left: 14, right: 14, bottom: Math.max(insets.bottom, 10) + 4 }}>
      <View style={[{ flexDirection: rtl ? "row-reverse" : "row", backgroundColor: C.card, borderRadius: 26, borderWidth: 1, borderColor: C.border, paddingVertical: 8, paddingHorizontal: 6 }, shadow, { shadowOpacity: 0.12 }]}>
        {TABS.map((tab) => {
          const index = state.routes.findIndex((r) => r.name === tab.name);
          const focused = state.index === index;
          return (
            <Pressable
              key={tab.name}
              onPress={() => !focused && navigation.navigate(state.routes[index].name)}
              style={{ flex: 1, alignItems: "center", gap: 3, paddingVertical: 4, borderRadius: 18, backgroundColor: focused ? "#f2f5fd" : "transparent" }}
            >
              <View style={{ width: 40, height: 34, alignItems: "center", justifyContent: "center", borderRadius: 17, backgroundColor: focused ? C.card : "transparent", ...(focused ? { ...shadow, shadowOpacity: 0.1, elevation: 2 } : {}) }}>
                <Ionicons name={focused ? tab.active : tab.icon} size={22} color={focused ? C.primaryDark : C.faint} />
                {tab.name === "index" && unread > 0 && (
                  <View style={{ position: "absolute", top: -6, [rtl ? "left" : "right"]: -8, backgroundColor: C.danger, borderRadius: 10, paddingHorizontal: 5, minWidth: 20, height: 18, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: C.card }}>
                    <Text style={{ color: "#fff", fontSize: 10, fontFamily: F.bold }}>{unread > 9 ? "+9" : unread}</Text>
                  </View>
                )}
              </View>
              <Text style={{ fontSize: 12, fontFamily: focused ? F.bold : F.medium, color: focused ? C.primaryDark : C.faint }}>{t(tab.label)}</Text>
              {focused && <View style={{ width: 22, height: 3, borderRadius: 2, backgroundColor: C.primaryDark }} />}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.bg } }}>
      {TABS.map((tab) => <Tabs.Screen key={tab.name} name={tab.name} />)}
    </Tabs>
  );
}
