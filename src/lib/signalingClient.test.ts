import { beforeEach, describe, expect, it, vi } from "vitest";
import { SIGNALING_EVENTS } from "@/contracts/signalingContract";

type Handler = (payload?: unknown) => void;

interface FakeSocket {
  connected: boolean;
  emitted: { event: string; payload: unknown }[];
  handlers: Map<string, Handler[]>;
  on: (event: string, handler: Handler) => FakeSocket;
  emit: (event: string, payload: unknown) => FakeSocket;
  disconnect: () => void;
  receive: (event: string, payload?: unknown) => void;
}

const sockets: FakeSocket[] = [];

const createFakeSocket = (): FakeSocket => {
  const socket: FakeSocket = {
    connected: false,
    emitted: [],
    handlers: new Map(),
    on: (event, handler) => {
      socket.handlers.set(event, [
        ...(socket.handlers.get(event) ?? []),
        handler,
      ]);
      return socket;
    },
    emit: (event, payload) => {
      socket.emitted.push({ event, payload });
      return socket;
    },
    disconnect: () => {
      socket.connected = false;
    },
    receive: (event, payload) => {
      if (event === "connect") socket.connected = true;
      for (const handler of socket.handlers.get(event) ?? []) handler(payload);
    },
  };
  sockets.push(socket);
  return socket;
};

vi.mock("socket.io-client", () => ({ io: () => createFakeSocket() }));
vi.mock("./apiServer", () => ({ apiServerUrl: () => "https://api.test" }));

const SCOPE = { room: "net-abc123", channel: "share" } as const;
const DEVICE_ID = "11111111-aaaa-4bbb-8ccc-000000000001";
const CALLER_ID = "22222222-aaaa-4bbb-8ccc-000000000002";

const loadClient = async () => {
  vi.resetModules();
  sockets.length = 0;
  return import("./signalingClient");
};

const lastJoinOf = (socket: FakeSocket): unknown => {
  const joins = emittedOf(socket, SIGNALING_EVENTS.join);
  return joins[joins.length - 1]?.payload;
};

const lastSocket = (): FakeSocket => {
  const socket = sockets[sockets.length - 1];
  if (!socket) throw new Error("No socket was opened");
  return socket;
};

const emittedOf = (socket: FakeSocket, event: string) =>
  socket.emitted.filter((entry) => entry.event === event);

beforeEach(() => {
  sockets.length = 0;
});

describe("signalling client", () => {
  it("joins and watches once connected, and again after a reconnection", async () => {
    const client = await loadClient();
    client.joinAsPeer(SCOPE, DEVICE_ID, { name: "Laptop", studio: null });
    client.watchPeers(SCOPE, () => {});
    const socket = lastSocket();
    expect(socket.emitted).toEqual([]);

    socket.receive("connect");
    socket.receive("disconnect");
    socket.receive("connect");
    expect(emittedOf(socket, SIGNALING_EVENTS.join)).toHaveLength(2);
    expect(emittedOf(socket, SIGNALING_EVENTS.watch)).toHaveLength(2);
  });

  it("keeps a peer listed while any holder gives a profile, and leaves when the last one goes", async () => {
    const client = await loadClient();
    const unlist = client.joinAsPeer(SCOPE, DEVICE_ID, {
      name: "Laptop",
      studio: null,
    });
    const socket = lastSocket();
    socket.receive("connect");
    const stopInbox = client.joinAsPeer(SCOPE, DEVICE_ID, null, () => {});
    expect(lastJoinOf(socket)).toMatchObject({
      peerId: DEVICE_ID,
      profile: { name: "Laptop" },
    });

    unlist();
    expect(lastJoinOf(socket)).toMatchObject({
      profile: null,
    });
    expect(emittedOf(socket, SIGNALING_EVENTS.leave)).toHaveLength(0);

    stopInbox();
    expect(emittedOf(socket, SIGNALING_EVENTS.leave)).toHaveLength(1);
    expect(socket.connected).toBe(false);
  });

  it("hands messages to the peer they were sent to, and peer lists to late watchers", async () => {
    const client = await loadClient();
    const received: string[] = [];
    client.joinAsPeer(SCOPE, DEVICE_ID, null, (from, message) =>
      received.push(`${from}:${message.type}`),
    );
    const first = vi.fn();
    client.watchPeers(SCOPE, first);
    const socket = lastSocket();
    socket.receive("connect");

    socket.receive(SIGNALING_EVENTS.message, {
      ...SCOPE,
      from: CALLER_ID,
      to: DEVICE_ID,
      message: { type: "offer", sdp: "v=0" },
    });
    socket.receive(SIGNALING_EVENTS.message, {
      ...SCOPE,
      from: CALLER_ID,
      to: "33333333-aaaa-4bbb-8ccc-000000000003",
      message: { type: "offer", sdp: "v=0" },
    });
    expect(received).toEqual([`${CALLER_ID}:offer`]);

    const peers = [{ peerId: CALLER_ID, name: "Phone", studio: null }];
    socket.receive(SIGNALING_EVENTS.peers, { ...SCOPE, peers });
    expect(first).toHaveBeenCalledWith(peers);
    const late = vi.fn();
    client.watchPeers(SCOPE, late);
    expect(late).toHaveBeenCalledWith(peers);
  });
});
