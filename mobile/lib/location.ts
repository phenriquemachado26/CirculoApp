import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import * as SecureStore from "expo-secure-store";
import { requestApi } from "./api";

export const LOCATION_TASK = "circuloapp-background-location";
const SHARING_KEY = "circuloapp.location.sharing";
const LOCATION_OPTIONS: Location.LocationTaskOptions = {
  accuracy: Location.Accuracy.Balanced,
  timeInterval: 60_000,
  distanceInterval: 0,
  deferredUpdatesInterval: 0,
  deferredUpdatesDistance: 0,
  pausesUpdatesAutomatically: false,
  showsBackgroundLocationIndicator: true,
  foregroundService: {
    notificationTitle: "Compartilhamento de localização ativo",
    notificationBody: "O CírculoApp está atualizando sua localização para seu círculo.",
    notificationColor: "#087e69",
    killServiceOnDestroy: false,
  },
};

TaskManager.defineTask(LOCATION_TASK, async ({ data, error }) => {
  if (error || !data) return;
  const locations = (data as { locations: Location.LocationObject[] }).locations;
  const latest = locations[locations.length - 1];
  if (!latest) return;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await requestApi("/api/mobile/localizacao", { method: "PUT", body: JSON.stringify({
        latitude: latest.coords.latitude, longitude: latest.coords.longitude, precisao: latest.coords.accuracy,
      }) });
      return;
    } catch (err) {
      if (attempt === 2) console.warn("Não foi possível enviar a posição em segundo plano.", err);
      else await new Promise((resolve) => setTimeout(resolve, 1_000 * (attempt + 1)));
    }
  }
});

export async function startSharing() {
  const foreground = await Location.requestForegroundPermissionsAsync();
  if (foreground.status !== "granted") throw new Error("A permissão de localização é necessária para compartilhar sua posição.");
  const background = await Location.requestBackgroundPermissionsAsync();
  if (background.status !== "granted") throw new Error("Permita localização em segundo plano para manter o compartilhamento com a tela bloqueada.");
  const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  await requestApi("/api/mobile/localizacao", { method: "PUT", body: JSON.stringify({
    latitude: current.coords.latitude, longitude: current.coords.longitude, precisao: current.coords.accuracy,
  }) });
  await Location.startLocationUpdatesAsync(LOCATION_TASK, LOCATION_OPTIONS);
  await SecureStore.setItemAsync(SHARING_KEY, "true");
}
export async function stopSharing() {
  if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) await Location.stopLocationUpdatesAsync(LOCATION_TASK);
  await SecureStore.deleteItemAsync(SHARING_KEY);
  await requestApi("/api/mobile/localizacao", { method: "DELETE" });
}
export async function sharingIsActive() { return Location.hasStartedLocationUpdatesAsync(LOCATION_TASK); }

export async function restoreSharingIfEnabled() {
  const running = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK);
  const requested = await SecureStore.getItemAsync(SHARING_KEY);
  if (running) {
    if (requested !== "true") await SecureStore.setItemAsync(SHARING_KEY, "true");
    return true;
  }
  if (requested !== "true") return false;

  const foreground = await Location.getForegroundPermissionsAsync();
  const background = await Location.getBackgroundPermissionsAsync();
  if (foreground.status !== "granted" || background.status !== "granted") return false;

  await Location.startLocationUpdatesAsync(LOCATION_TASK, LOCATION_OPTIONS);
  return true;
}
