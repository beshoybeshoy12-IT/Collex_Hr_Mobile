import * as Location from "expo-location";
import NetInfo from "@react-native-community/netinfo";
import { api, ApiError, unwrap } from "./api";
import { deviceId, registerDevice } from "./device";

NetInfo.configure({ shouldFetchWiFiSSID: true });

const withTimeout = <T,>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))]);

/**
 * Best fix we can get (waits up to ~10 s for < 50 m). Never throws: no permission,
 * GPS off or no fix just means no coordinates — the server decides (employees
 * allowed to punch remotely / working from home are accepted without them).
 */
async function position(): Promise<Location.LocationObject | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return null;
    let best: Location.LocationObject | null = await Location.getLastKnownPositionAsync({ maxAge: 60000 }).catch(() => null);
    const deadline = Date.now() + 10000;
    while (Date.now() < deadline) {
      const fix = await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest }).catch(() => null), 6000);
      if (!fix) break;
      if (!best || (fix.coords.accuracy ?? 999) < (best.coords.accuracy ?? 999)) best = fix;
      if ((best.coords.accuracy ?? 999) <= 50) break;
    }
    return best;
  } catch {
    return null;
  }
}

async function wifiBssid(): Promise<string | undefined> {
  try {
    const state = await NetInfo.fetch("wifi");
    const bssid = (state.details as { bssid?: string } | null)?.bssid;
    return bssid && bssid !== "02:00:00:00:00:00" ? bssid : undefined;
  } catch {
    return undefined;
  }
}

/** Check in / out; the server decides (geofence, device, status) and answers with today's state. */
export async function punch(kind: "check-in" | "check-out") {
  const fix = await position();
  const body = {
    device_id: await deviceId(),
    ...(fix
      ? {
          latitude: Number(fix.coords.latitude.toFixed(6)),
          longitude: Number(fix.coords.longitude.toFixed(6)),
          accuracy: fix.coords.accuracy ?? undefined,
          is_mock_location: !!fix.mocked,
        }
      : { is_mock_location: false }),
    wifi_bssid: await wifiBssid(),
  };
  const send = () => api(`/me/attendance/${kind}/`, { method: "POST", body });
  try {
    return unwrap<{ punch: any; today: any }>(await send());
  } catch (e) {
    // a fresh install / reinstall: bind the phone, then try once more
    if (e instanceof ApiError && e.code === "DEVICE_NOT_REGISTERED") {
      await registerDevice();
      return unwrap<{ punch: any; today: any }>(await send());
    }
    throw e;
  }
}
