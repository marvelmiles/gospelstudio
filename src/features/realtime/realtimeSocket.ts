import type { Socket } from "socket.io-client";
import {
  REALTIME_EVENTS,
  type CameraSignal,
} from "@/contracts/realtimeContract";

/* The open connection, kept apart from realtimeConnection so camera code can send on it without importing the account and store modules that the connection needs. Those lead back to the studio, and importing them from here would close a loop that breaks module loading. */
let current: Socket | null = null;

export const setRealtimeSocket = (socket: Socket | null): void => {
  current = socket;
};

/* Sends a camera message to another signed-in device of this account. False when not connected. */
export const sendCameraSignal = (to: string, signal: CameraSignal): boolean => {
  if (!current?.connected) return false;
  current.emit(REALTIME_EVENTS.cameraSignal, { to, signal });
  return true;
};
