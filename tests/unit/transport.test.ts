import { afterEach, expect, it, vi } from "vitest";
import { Transport } from "../../web/src/net/transport";
class FakeSocket {
  static OPEN = 1;
  static instances: FakeSocket[] = [];
  readyState = 1;
  sent: unknown[] = [];
  onopen?: () => void;
  onmessage?: (e: { data: string }) => void;
  onclose?: (e: { code: number }) => void;
  onerror?: () => void;
  constructor(_url: string) {
    FakeSocket.instances.push(this);
  }
  send(s: string) {
    this.sent.push(JSON.parse(s));
  }
  close() {
    this.readyState = 3;
  }
}
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  FakeSocket.instances = [];
});
it("terminal takeover stops even when the delayed error has not arrived", () => {
  vi.useFakeTimers();
  vi.stubGlobal("location", { search: "?lag=600" });
  vi.stubGlobal("WebSocket", FakeSocket);
  const messages: unknown[] = [];
  const t = new Transport(
    "ws://test",
    "ABCDEF",
    "secret",
    (m) => messages.push(m),
    () => {},
  );
  const ws = FakeSocket.instances[0];
  ws.onmessage?.({
    data: JSON.stringify({
      t: "err",
      code: "REPLACED",
      msg: "已在其他页面打开",
    }),
  });
  ws.onclose?.({ code: 4001 });
  vi.advanceTimersByTime(3000);
  expect(t.stopped).toBe(true);
  expect(FakeSocket.instances).toHaveLength(1);
  expect(messages).toContainEqual({
    t: "err",
    code: "REPLACED",
    msg: "已在其他页面打开",
  });
  t.stop();
});
it("jitter never reorders outgoing actions", () => {
  vi.useFakeTimers();
  vi.stubGlobal("location", { search: "?lag=300&jitter=200" });
  vi.stubGlobal("WebSocket", FakeSocket);
  vi.spyOn(Math, "random")
    .mockReturnValueOnce(1)
    .mockReturnValueOnce(0)
    .mockReturnValueOnce(0.5);
  const t = new Transport(
    "ws://test",
    "ABCDEF",
    "secret",
    () => {},
    () => {},
  );
  t.send({ t: "chat", text: "first" });
  t.send({ t: "chat", text: "second" });
  t.send({ t: "chat", text: "third" });
  vi.advanceTimersByTime(1000);
  expect(FakeSocket.instances[0].sent).toEqual([
    { t: "chat", text: "first" },
    { t: "chat", text: "second" },
    { t: "chat", text: "third" },
  ]);
  t.stop();
});

it("authentication close preserves the delayed VERSION error without retrying", () => {
  vi.useFakeTimers();
  vi.stubGlobal("location", { search: "?lag=900" });
  vi.stubGlobal("WebSocket", FakeSocket);
  const messages: unknown[] = [];
  const t = new Transport(
    "ws://test",
    "ABCDEF",
    "secret",
    (m) => messages.push(m),
    () => {},
  );
  const ws = FakeSocket.instances[0];
  ws.onmessage?.({
    data: JSON.stringify({ t: "err", code: "VERSION", msg: "请刷新页面" }),
  });
  ws.onclose?.({ code: 4003 });
  vi.advanceTimersByTime(3000);
  expect(t.stopped).toBe(true);
  expect(FakeSocket.instances).toHaveLength(1);
  expect(messages).toContainEqual({
    t: "err",
    code: "VERSION",
    msg: "请刷新页面",
  });
  t.stop();
});
it("a dense delayed burst uses a FIFO even when browser timers wake together", () => {
  vi.useFakeTimers();
  vi.stubGlobal("location", { search: "?lag=200&jitter=40" });
  vi.stubGlobal("WebSocket", FakeSocket);
  const t = new Transport(
      "ws://test",
      "ABCDEF",
      "secret",
      () => {},
      () => {},
    ),
    callbacks: (() => void)[] = [];
  const clock = vi.spyOn(performance, "now").mockReturnValue(0);
  vi.spyOn(globalThis, "setTimeout").mockImplementation(((fn: () => void) => {
    callbacks.push(fn);
    return 98765;
  }) as any);
  for (let i = 0; i < 100; i++) t.send({ t: "chat", text: String(i) });
  expect(callbacks).toHaveLength(1);
  clock.mockReturnValue(1000);
  for (const fn of callbacks.reverse()) fn();
  expect(FakeSocket.instances[0].sent).toEqual(
    Array.from({ length: 100 }, (_, i) => ({ t: "chat", text: String(i) })),
  );
  t.stop();
});

function connectedPair() {
  vi.useFakeTimers({
    toFake: [
      "setTimeout",
      "clearTimeout",
      "setInterval",
      "clearInterval",
      "performance",
    ],
  });
  const device = new EventTarget();
  vi.stubGlobal("location", { search: "" });
  vi.stubGlobal("window", device);
  vi.stubGlobal("WebSocket", FakeSocket);
  const statuses: string[] = [];
  const link = new Transport(
    "ws://test",
    "ABCDEF",
    "secret",
    () => {},
    (s) => statuses.push(s),
  );
  const socket = FakeSocket.instances[0];
  const receive = (ws: FakeSocket, data: object) => {
    ws.onmessage?.({ data: JSON.stringify(data) });
    // Even a zero-latency transport queues delivery on a browser task.
    vi.advanceTimersByTime(0);
  };
  const welcome = (ws: FakeSocket) =>
    receive(ws, { t: "welcome", room: { seq: 5 }, now: Date.now() });
  welcome(socket);
  return { device, link, socket, statuses, receive, welcome };
}

it("only a ping sent after the outage restores the existing connection", () => {
  const { device, link, socket, statuses, receive } = connectedPair();
  vi.advanceTimersByTime(250);
  const old = performance.now();
  device.dispatchEvent(new Event("offline"));
  device.dispatchEvent(new Event("online"));
  receive(socket, { t: "pong", c: old, s: Date.now() });
  expect(statuses.at(-1)).toContain("重连");
  vi.advanceTimersByTime(250);
  receive(socket, { t: "pong", c: performance.now(), s: Date.now() });
  expect(statuses.at(-1)).toBe("已连接");
  vi.advanceTimersByTime(11000);
  expect(FakeSocket.instances).toHaveLength(1);
  link.stop();
});

it("a second drop rejects a heartbeat from the brief online interval without delaying reconnect", () => {
  const { device, link, socket, statuses, receive } = connectedPair();
  vi.advanceTimersByTime(100);
  device.dispatchEvent(new Event("offline"));
  vi.advanceTimersByTime(70);
  device.dispatchEvent(new Event("online"));
  vi.advanceTimersByTime(80);
  const request = performance.now();
  vi.advanceTimersByTime(8);
  device.dispatchEvent(new Event("offline"));
  vi.advanceTimersByTime(11);
  receive(socket, { t: "pong", c: request, s: Date.now() });
  expect(statuses.at(-1)).toContain("重连");
  vi.advanceTimersByTime(6500);
  device.dispatchEvent(new Event("offline"));
  vi.advanceTimersByTime(3000);
  expect(FakeSocket.instances).toHaveLength(2);
  expect(socket.readyState).toBe(3);
  link.stop();
});

it("a half-open room replaces its socket and retries the original unacknowledged vote", async () => {
  const { device, link, socket, statuses, receive, welcome } = connectedPair();
  const action = link.action({ type: "rematch" }, 5);
  vi.advanceTimersByTime(1);
  const vote = socket.sent.find((item: any) => item.t === "act") as {
    aid: string;
  };
  expect(vote.aid).toBeTruthy();
  device.dispatchEvent(new Event("offline"));
  vi.advanceTimersByTime(9000);
  expect(socket.readyState).toBe(3);
  expect(link.connected).toBe(false);
  // A close callback or late packet on the superseded link cannot
  // cancel the next connection or settle a vote on its behalf.
  socket.onclose?.({ code: 4001 });
  receive(socket, { t: "ack", aid: vote.aid, ok: false });
  vi.advanceTimersByTime(501);
  expect(FakeSocket.instances).toHaveLength(2);
  const next = FakeSocket.instances[1];
  welcome(next);
  vi.advanceTimersByTime(1);
  expect(statuses.at(-1)).toBe("已连接");
  expect(next.sent.filter((m: any) => m.t === "act")).toEqual([vote]);
  receive(next, { t: "ack", aid: vote.aid, ok: true });
  await expect(action).resolves.toBeUndefined();
  vi.advanceTimersByTime(9000);
  expect(next.sent.filter((m: any) => m.t === "act")).toEqual([vote]);
  link.stop();
  device.dispatchEvent(new Event("offline"));
  vi.advanceTimersByTime(16000);
  expect(FakeSocket.instances).toHaveLength(2);
  expect(vi.getTimerCount()).toBe(0);
});
