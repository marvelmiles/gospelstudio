import { io, type Socket } from "socket.io-client";
import { REALTIME_PATH } from "@/contracts/realtimeContract";
import {
  SIGNALING_EVENTS,
  SIGNALING_NAMESPACE,
  deliveredMessageSchema,
  peerListSchema,
  type JoinRequest,
  type ListedPeer,
  type PeerProfile,
  type SignalingMessage,
  type SignalingScope,
} from "@/contracts/signalingContract";
import { apiServerUrl } from "./apiServer";

/* Nearby device signalling through the GospelStudio API. One socket is opened when the first device joins or watches a room, and closed once nothing is using it. After a reconnection every join and watch is sent again, so a phone that slept shows up again on its own. */

export const signalingConfigured = apiServerUrl() !== null;

export type PeersListener = (peers: ListedPeer[]) => void;
export type MessageListener = (from: string, message: SignalingMessage) => void;

interface JoinEntry {
  scope: SignalingScope;
  peerId: string;
  /* Each holder's profile; the peer is listed while any holder gives one. */
  holders: Map<symbol, PeerProfile | null>;
  listeners: Set<MessageListener>;
}

interface WatchEntry {
  scope: SignalingScope;
  listeners: Set<PeersListener>;
  latest: ListedPeer[] | null;
}

const scopeKey = ({ room, channel }: SignalingScope): string =>
  `${channel}:${room}`;
const joinKey = (scope: SignalingScope, peerId: string): string =>
  `${scopeKey(scope)}:${peerId}`;

const joins = new Map<string, JoinEntry>();
const watches = new Map<string, WatchEntry>();
let socket: Socket | null = null;

const joinRequestOf = (entry: JoinEntry): JoinRequest => ({
  room: entry.scope.room,
  channel: entry.scope.channel,
  peerId: entry.peerId,
  profile: [...entry.holders.values()].find((profile) => profile) ?? null,
});

const emitWhenConnected = (event: string, payload: unknown): void => {
  if (socket?.connected) socket.emit(event, payload);
};

const resendAll = (): void => {
  for (const entry of joins.values())
    socket?.emit(SIGNALING_EVENTS.join, joinRequestOf(entry));
  for (const entry of watches.values())
    socket?.emit(SIGNALING_EVENTS.watch, entry.scope);
};

const onPeers = (payload: unknown): void => {
  const list = peerListSchema.safeParse(payload);
  if (!list.success) return;
  const entry = watches.get(scopeKey(list.data));
  if (!entry) return;
  entry.latest = list.data.peers;
  for (const listener of entry.listeners) listener(list.data.peers);
};

const onMessage = (payload: unknown): void => {
  const delivered = deliveredMessageSchema.safeParse(payload);
  if (!delivered.success) return;
  const entry = joins.get(joinKey(delivered.data, delivered.data.to));
  if (!entry) return;
  for (const listener of entry.listeners)
    listener(delivered.data.from, delivered.data.message);
};

const connection = (): Socket => {
  if (socket) return socket;
  const base = apiServerUrl();
  if (!base) throw new Error("Nearby devices need the GospelStudio API.");
  socket = io(`${base}${SIGNALING_NAMESPACE}`, {
    path: REALTIME_PATH,
    transports: ["websocket", "polling"],
  });
  socket.on("connect", resendAll);
  socket.on(SIGNALING_EVENTS.peers, onPeers);
  socket.on(SIGNALING_EVENTS.message, onMessage);
  return socket;
};

const closeWhenUnused = (): void => {
  if (joins.size > 0 || watches.size > 0 || !socket) return;
  socket.disconnect();
  socket = null;
};

/* Receives messages sent to peerId in the scope until the returned function is called. With a profile, the peer is also listed to devices watching the scope. */
export const joinAsPeer = (
  scope: SignalingScope,
  peerId: string,
  profile: PeerProfile | null,
  onMessageReceived?: MessageListener,
): (() => void) => {
  connection();
  const key = joinKey(scope, peerId);
  const entry: JoinEntry = joins.get(key) ?? {
    scope,
    peerId,
    holders: new Map(),
    listeners: new Set(),
  };
  joins.set(key, entry);
  const holder = Symbol(peerId);
  entry.holders.set(holder, profile);
  if (onMessageReceived) entry.listeners.add(onMessageReceived);
  emitWhenConnected(SIGNALING_EVENTS.join, joinRequestOf(entry));

  let isLeft = false;
  return () => {
    if (isLeft) return;
    isLeft = true;
    entry.holders.delete(holder);
    if (onMessageReceived) entry.listeners.delete(onMessageReceived);
    if (entry.holders.size > 0) {
      emitWhenConnected(SIGNALING_EVENTS.join, joinRequestOf(entry));
      return;
    }
    joins.delete(key);
    emitWhenConnected(SIGNALING_EVENTS.leave, {
      room: scope.room,
      channel: scope.channel,
      peerId,
    });
    closeWhenUnused();
  };
};

/* Calls onPeersChanged with the peers listed in the scope, now and whenever they change, until the returned function is called. */
export const watchPeers = (
  scope: SignalingScope,
  onPeersChanged: PeersListener,
): (() => void) => {
  connection();
  const key = scopeKey(scope);
  const existing = watches.get(key);
  const entry: WatchEntry = existing ?? {
    scope,
    listeners: new Set(),
    latest: null,
  };
  watches.set(key, entry);
  entry.listeners.add(onPeersChanged);
  if (!existing) emitWhenConnected(SIGNALING_EVENTS.watch, scope);
  else if (entry.latest) onPeersChanged(entry.latest);

  let isStopped = false;
  return () => {
    if (isStopped) return;
    isStopped = true;
    entry.listeners.delete(onPeersChanged);
    if (entry.listeners.size > 0) return;
    watches.delete(key);
    emitWhenConnected(SIGNALING_EVENTS.unwatch, scope);
    closeWhenUnused();
  };
};

/* from must be a peer id joined with joinAsPeer. Sent once connected, if the socket is reconnecting. */
export const sendSignal = (
  scope: SignalingScope,
  from: string,
  to: string,
  message: SignalingMessage,
): void => {
  connection().emit(SIGNALING_EVENTS.send, {
    room: scope.room,
    channel: scope.channel,
    from,
    to,
    message,
  });
};
