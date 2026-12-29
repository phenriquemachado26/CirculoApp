import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { requestApi } from "./api";

export const LOCATION_TASK = "circuloapp-background-location";
TaskManager.defineTask(LOCATION_TASK, async ({ data, error }) => {
  if (error || !data) return;
  const locations = (data as { locations: Location.LocationObject[] }).locations;
  const latest = locations[locations.length - 1];
  if (!latest) return;
  try {
    await requestApi("/api/mobile/localizacao", { method: "PUT", body: JSON.stringify({
      latitude: latest.coords.latitude, longitude: latest.coords.longitude, precisao: latest.coords.accuracy,
    }) });
  } catch (err) { console.warn("Não foi possível enviar a posição em segundo plano.", err); }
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
  await Location.startLocationUpdatesAsync(LOCATION_TASK, {
    accuracy: Location.Accuracy.Balanced, timeInterval: 60_000, distanceInterval: 0,
    deferredUpdatesInterval: 0, deferredUpdatesDistance: 0, pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: { notificationTitle: "Compartilhamento de localização ativo", notificationBody: "O CírculoApp está atualizando sua localização para seu círculo.", notificationColor: "#087e69" },
  });
}
export async function stopSharing() {
  if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) await Location.stopLocationUpdatesAsync(LOCATION_TASK);
  await requestApi("/api/mobile/localizacao", { method: "DELETE" });
}
export async function sharingIsActive() { return Location.hasStartedLocationUpdatesAsync(LOCATION_TASK); }
