import { frames } from "../shared/wire";
import { randomBytes, randomUUID } from "node:crypto";
import { imageInfo } from "./images";
import { text as checkedText } from "../shared/text";
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { readFileSync, statSync, existsSync } from "node:fs";
import { resolve, dirname, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer, WebSocket } from "ws";
import { Store } from "./store";
import { cards } from "../shared/content/cards";
import { RoomManager, hash, type LiveRoom, type Peer } from "./rooms";
import { Matchmaking } from "./matchmaking";
import { Presence } from "./presence";
import { Bucket } from "./ratelimit";
import { AsyncTides } from "./tide-async";
import {
  apply as islandApply,
  grantReward,
  newIsland,
  normalize as normalizeIsland,
  rewardFor,
  withdrawCards,
  depositCards,
  type Island,
} from "../shared/island/rules";
import { loadKeys, Pusher, validSubscription, type PushMessage } from "./push";
import {
  VERSION,
  COLORS,
  errors,
  validProfile,
  type ErrCode,
  type Seat,
  type ClientMessage,
  type ServerMessage,
} from "../shared/protocol";
interface Options {
  port?: number;
  base?: string;
  data?: string;
  web?: string;
  lag?: number;
  creationLimit?: number;
  pusher?: Pusher | null;
}
export function createApp(options: Options = {}) {
  const base =
    "/" +
    (options.base ?? process.env.BASE_PATH ?? "/")
      .split("/")
      .filter(Boolean)
      .join("/");
  const prefix = base === "/" ? "" : base;
  const data =
    options.data ?? resolve(process.env.DATA_DIR || "data", "duo.db");
  const web =
    options.web ?? resolve(dirname(fileURLToPath(import.meta.url)), "web");
  const store = new Store(data),
    manager = new RoomManager(store),
    matchmaking = new Matchmaking(manager),
    presence = new Presence(),
    matchLimits = new Map<string, { bucket: Bucket; at: number }>(),
    testLimits = new Map<string, Bucket>(),
    limits = new Map<string, { bucket: Bucket; at: number }>();
  const pushKeys =
    options.pusher === undefined
      ? loadKeys(
          process.env.PUSH_KEYS_FILE ||
            resolve(dirname(data), "push-keys.json"),
        )
      : null;
  const pusher =
    options.pusher === undefined
      ? pushKeys && new Pusher(pushKeys)
      : options.pusher;
  // 给某个座位的所有设备发通知；失效的订阅顺手删掉。返回送达的设备数。
  async function notify(code: string, seat: Seat, message: PushMessage) {
    if (!pusher) return 0;
    let sent = 0;
    for (const sub of store.pushTargets(code, seat)) {
      const result = await pusher.send(sub, message);
      if (result === "gone") store.deletePush(sub.endpoint);
      if (result === "ok") sent++;
    }
    return sent;
  }
  // 半途岛的存档：读出来补齐旧字段；改完版本 +1 并通知房间里的人刷新
  function loadIsland(code: string, now = Date.now()) {
    const saved = store.island(code);
    if (saved)
      return { version: saved.version, island: normalizeIsland(saved.island) };
    const fresh = { version: 0, island: newIsland(now) };
    store.saveIsland(code, 0, fresh.island);
    return fresh;
  }
  function saveIsland(code: string, version: number, island: Island) {
    store.saveIsland(code, version, island);
    for (const p of manager.rooms.get(code)?.peers ?? [])
      p?.send({
        t: "extra",
        event: { run: "room", kind: "island", at: Date.now(), data: {} },
      });
  }
  const islandLink = {
    takeCards(code: string, seat: Seat) {
      const saved = loadIsland(code);
      const r = withdrawCards(saved.island, seat);
      if (r.cards.length) saveIsland(code, saved.version + 1, r.island);
      return r.cards;
    },
    returnCards(code: string, seat: Seat, cards: string[]) {
      const saved = loadIsland(code);
      saveIsland(
        code,
        saved.version + 1,
        depositCards(saved.island, seat, cards),
      );
    },
    reward(code: string, seat: Seat, won: boolean) {
      const saved = loadIsland(code);
      const reward = rewardFor(saved.island, seat, won, Math.random);
      saveIsland(
        code,
        saved.version + 1,
        grantReward(saved.island, seat, reward),
      );
      return reward;
    },
  };
  // 异步潮汐棋：变化时通知房间里在线的人刷新，需要时给对方发提醒
  const tides = new AsyncTides(
    store,
    (code) => {
      for (const p of manager.rooms.get(code)?.peers ?? [])
        p?.send({
          t: "extra",
          event: { run: "room", kind: "tide", at: Date.now(), data: {} },
        });
    },
    (code, seat, message) => void notify(code, seat, message).catch(() => {}),
    (code) => {
      const profiles = manager.require(code).data.profiles;
      return [profiles[0]?.nickname || "TA", profiles[1]?.nickname || "TA"];
    },
    islandLink,
  );
  const tideTimer = setInterval(() => tides.tick(Date.now()), 500);
  tideTimer.unref();
  const lag = Math.max(
    0,
    Math.min(2000, options.lag ?? (Number(process.env.DUO_LAG_MS) || 0)),
  );
  function json(res: ServerResponse, status: number, value: unknown) {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(JSON.stringify(value));
  }
  async function body(req: IncomingMessage) {
    if (!req.headers["content-type"]?.startsWith("application/json"))
      throw new Error("INVALID");
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 16384) throw new Error("INVALID");
      chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString());
  }
  const server = createServer(async (req, res) => {
    try {
      if (req.headers.origin) {
        const origin = new URL(req.headers.origin);
        if (origin.host !== req.headers.host) {
          json(res, 403, { error: "INVALID", message: "来源不匹配" });
          return;
        }
      }
      const path = new URL(req.url || "/", "http://localhost").pathname;
      if (path === prefix + "/api/health") {
        json(res, 200, { ok: true, version: VERSION });
        return;
      }
      if (path === prefix + "/api/push/key") {
        json(res, 200, { key: pusher?.keys.publicKey ?? null });
        return;
      }
      if (path.startsWith(prefix + "/api/")) {
        const route = path.slice((prefix + "/api/").length).split("/"),
          code = route[1];
        if (route[0] === "device" && route.length === 2) {
          const raw = req.headers.cookie
            ?.split(";")
            .map((part) => part.trim())
            .find((part) => part.startsWith("duo_device="))
            ?.slice("duo_device=".length);
          const device = raw && /^[a-f0-9]{64}$/.test(raw) ? hash(raw) : null;
          const now = Date.now();
          if (route[1] === "last" && req.method === "GET") {
            json(res, 200, {
              code: device ? store.deviceLast(device, now) : null,
            });
            return;
          }
          if (req.method !== "POST") throw new Error("INVALID");
          const input = await body(req);
          if (
            typeof input.code !== "string" ||
            !/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/.test(input.code) ||
            !["primary", "local"].includes(input.slot)
          )
            throw new Error("INVALID");
          const room = manager.require(input.code);
          const slot = input.slot as "primary" | "local";
          if (route[1] === "bind") {
            const seat = manager.auth(
              room,
              req.headers.authorization?.replace(/^Bearer /, ""),
            );
            const secret =
              raw && device ? raw : randomBytes(32).toString("hex");
            const deviceHash = device || hash(secret);
            const otherSlot = slot === "primary" ? "local" : "primary";
            if (
              store.deviceSeat(deviceHash, input.code, otherSlot, now) === seat
            )
              throw new Error("INVALID");
            store.bindDevice(deviceHash, input.code, slot, seat, now);
            const secure =
              (req.socket as { encrypted?: boolean }).encrypted ||
              (process.env.TRUST_PROXY === "1" &&
                req.headers["x-forwarded-proto"] === "https");
            res.setHeader(
              "Set-Cookie",
              `duo_device=${secret}; Path=${prefix}/api/device; HttpOnly; SameSite=Lax; Max-Age=7776000${secure ? "; Secure" : ""}`,
            );
            json(res, 200, { ok: true });
            return;
          }
          if (route[1] === "recover") {
            if (!device) throw new Error("BAD_TOKEN");
            const seat = store.deviceSeat(device, input.code, slot, now);
            if (seat === null) throw new Error("BAD_TOKEN");
            const result = manager.rotateSeat(room, seat, device);
            store.bindDevice(device, input.code, slot, seat, now);
            json(res, 200, result);
            return;
          }
          throw new Error("INVALID");
        }
        if (
          route[0] === "presence" &&
          route.length === 1 &&
          req.method === "POST"
        ) {
          const input = await body(req);
          json(res, 200, { online: presence.heartbeat(input.clientId) });
          return;
        }
        if (route[0] === "matchmaking" && route.length === 1) {
          if (req.method === "POST") {
            const input = await body(req);
            if (
              !validProfile(input.profile) ||
              typeof input.clientId !== "string"
            )
              throw new Error("INVALID");
            const forwarded =
              process.env.TRUST_PROXY === "1"
                ? req.headers["x-real-ip"]
                : undefined;
            const ip =
              (typeof forwarded === "string"
                ? forwarded
                : req.socket.remoteAddress) || "unknown";
            let entry = matchLimits.get(ip);
            if (!entry) {
              entry = { bucket: new Bucket(1 / 3, 20), at: Date.now() };
              matchLimits.set(ip, entry);
            }
            entry.at = Date.now();
            if (!entry.bucket.take()) throw new Error("RATE_LIMITED");
            json(
              res,
              201,
              matchmaking.start(input.clientId, {
                ...input.profile,
                nickname: input.profile.nickname.trim(),
              }),
            );
            return;
          }
          const ticket =
            req.headers.authorization?.replace(/^Bearer /, "") || "";
          if (req.method === "GET") {
            json(res, 200, matchmaking.status(ticket));
            return;
          }
          if (req.method === "DELETE") {
            json(res, 200, matchmaking.cancel(ticket));
            return;
          }
          throw new Error("INVALID");
        }
        if (route[0] !== "rooms") throw new Error("ROOM_NOT_FOUND");
        if (route.length === 1 && req.method === "POST") {
          const input = await body(req);
          if (!validProfile(input.profile)) throw new Error("INVALID");
          const forwarded =
            process.env.TRUST_PROXY === "1"
              ? req.headers["x-real-ip"]
              : undefined;
          const ip =
            (typeof forwarded === "string"
              ? forwarded
              : req.socket.remoteAddress) || "unknown";
          let entry = limits.get(ip);
          if (!entry) {
            entry = {
              bucket: new Bucket(
                (options.creationLimit ?? 10) / 3600,
                options.creationLimit ?? 10,
              ),
              at: Date.now(),
            };
            limits.set(ip, entry);
          }
          entry.at = Date.now();
          if (!entry.bucket.take()) throw new Error("RATE_LIMITED");
          json(
            res,
            201,
            manager.create({
              ...input.profile,
              nickname: input.profile.nickname.trim(),
            }),
          );
          return;
        }
        if (!/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/.test(code || ""))
          throw new Error("ROOM_NOT_FOUND");
        const room = manager.require(code);
        if (route.length === 2 && req.method === "GET") {
          const p = room.data.profiles[0];
          json(res, 200, {
            exists: true,
            full: !!room.data.profiles[1],
            host: { nickname: p.nickname, avatar: p.avatar },
            hostOnline: room.view.online[0],
            availableColors: COLORS.filter((c) => c !== p.color),
          });
          return;
        }
        if (
          route.length === 3 &&
          route[2] === "join" &&
          req.method === "POST"
        ) {
          const input = await body(req);
          if (!validProfile(input.profile)) throw new Error("INVALID");
          json(
            res,
            201,
            manager.join(code, {
              ...input.profile,
              nickname: input.profile.nickname.trim(),
            }),
          );
          return;
        }
        if (
          route.length === 3 &&
          route[2] === "rebind" &&
          req.method === "POST"
        ) {
          const input = await body(req);
          json(res, 200, manager.rebind(room, input.secret));
          return;
        }
        const seat = manager.auth(
          room,
          req.headers.authorization?.replace(/^Bearer /, ""),
        );
        if (route[2] === "images") {
          if (req.method === "POST" && route.length === 3) {
            const chunks: Buffer[] = [];
            let size = 0;
            for await (const chunk of req) {
              size += chunk.length;
              if (size > 2 * 1024 * 1024) throw new Error("INVALID");
              chunks.push(chunk);
            }
            const bytes = Buffer.concat(chunks),
              info = imageInfo(bytes);
            if (req.headers["content-type"]?.split(";")[0] !== info.mime)
              throw new Error("INVALID");
            const imageId = store.addImage(code, bytes, info.mime, info.ratio);
            manager.persist(room);
            json(res, 201, { imageId, ratio: info.ratio });
            return;
          }
          if (
            req.method === "GET" &&
            route.length === 4 &&
            /^[a-f0-9-]{36}$/.test(route[3])
          ) {
            const image = store.image(code, route[3]);
            res.writeHead(200, {
              "Content-Type": image.mime,
              "Cache-Control": "private, max-age=3600",
              "X-Content-Type-Options": "nosniff",
            });
            res.end(image.body);
            return;
          }
          throw new Error("INVALID");
        }
        if (route[2] === "game-data" && req.method === "GET") {
          const url = new URL(req.url!, "http://localhost");
          if (!room.extra || url.searchParams.get("run") !== room.extra.run)
            throw new Error("STALE");
          json(
            res,
            200,
            room.extra.data?.(seat, url.searchParams.get("kind") || "") ?? {},
          );
          return;
        }
        if (route[2] === "gallery" && req.method === "GET") {
          const offset = Number(
            new URL(req.url!, "http://localhost").searchParams.get("offset") ||
              0,
          );
          if (!Number.isSafeInteger(offset) || offset < 0)
            throw new Error("INVALID");
          json(
            res,
            200,
            route.length === 4
              ? store.galleryItem(code, route[3])
              : { items: store.gallery(code, offset) },
          );
          return;
        }
        if (route[2] === "history" && req.method === "GET") {
          json(res, 200, { matches: store.history(code) });
          return;
        }
        if (route[2] === "custom") {
          if (req.method === "GET") {
            json(res, 200, {
              items: store
                .custom(code)
                .filter((x) => x.kind !== "word" || x.author === seat),
            });
            return;
          }
          if (req.method === "POST") {
            const input = await body(req);
            if (route.length === 3) {
              let data: any;
              if (input.kind === "word")
                data = { word: checkedText(input.word, 20) };
              else if (input.kind === "question") {
                const question = checkedText(input.text, 60);
                if (
                  input.options !== undefined &&
                  (!Array.isArray(input.options) || input.options.length !== 4)
                )
                  throw new Error("INVALID");
                data = {
                  text: question,
                  options: input.options?.map((x: unknown) =>
                    checkedText(x, 30),
                  ),
                };
              } else if (input.kind === "promise")
                data = {
                  text: checkedText(input.text, 60),
                  accepted: false,
                  done: false,
                };
              else throw new Error("INVALID");
              const id = store.addCustom(code, input.kind, seat, data);
              manager.persist(room);
              json(res, 201, { id });
            } else if (route.length === 4) {
              const item = store.custom(code).find((x) => x.id === route[3]);
              if (!item || item.kind !== "promise") throw new Error("INVALID");
              if (
                input.action === "accept" &&
                seat !== item.author &&
                !item.data.accepted
              )
                item.data.accepted = true;
              else if (input.action === "done" && item.data.accepted)
                item.data.done = true;
              else throw new Error("INVALID");
              store.updateCustom(code, item.id, item.data);
              manager.persist(room);
              json(res, 200, { ok: true });
            } else throw new Error("INVALID");
            for (const p of room.peers)
              p?.send({
                t: "extra",
                event: {
                  run: "room",
                  kind: "library",
                  at: Date.now(),
                  data: {},
                },
              });
            return;
          }
        }
        if (
          route.length === 3 &&
          route[2] === "rebind-link" &&
          req.method === "POST"
        ) {
          json(res, 200, {
            secret: manager.transfer(room, seat),
            expiresIn: 600,
            origin: process.env.PUBLIC_ORIGIN || null,
          });
          return;
        }
        if (route[2] === "island" && route.length === 3) {
          const now = Date.now();
          let saved = loadIsland(code, now);
          if (req.method === "POST") {
            const result = islandApply(
              saved.island,
              seat,
              await body(req),
              now,
              randomUUID,
              Object.keys(room.data.stamps || {}).length > 0,
            );
            saved = { version: saved.version + 1, island: result.island };
            saveIsland(code, saved.version, saved.island);
            if (result.tell) {
              const name = room.data.profiles[seat]?.nickname || "TA";
              void notify(code, (1 - seat) as Seat, {
                title: "半途岛",
                body: name + result.tell,
                url: "r/" + code + "#island",
                tag: "island-" + code,
              }).catch(() => {});
            }
          } else if (req.method !== "GET") throw new Error("INVALID");
          json(res, 200, { ...saved, now });
          return;
        }
        if (route[2] === "tide" && route.length === 3) {
          const now = Date.now();
          if (req.method === "POST")
            tides.act(code, seat, await body(req), now);
          else if (req.method !== "GET") throw new Error("INVALID");
          json(res, 200, { match: tides.view(code, seat, now) });
          return;
        }
        if (route[2] === "push" && route.length === 3) {
          const input = await body(req);
          if (req.method === "POST") {
            if (!pusher || !validSubscription(input))
              throw new Error("INVALID");
            store.savePush(code, seat, input, Date.now());
            json(res, 200, { ok: true });
            return;
          }
          if (req.method === "DELETE" && typeof input.endpoint === "string") {
            store.deletePush(input.endpoint, code, seat);
            json(res, 200, { ok: true });
            return;
          }
          throw new Error("INVALID");
        }
        if (
          route[2] === "push" &&
          route[3] === "test" &&
          route.length === 4 &&
          req.method === "POST"
        ) {
          const key = code + seat;
          let bucket = testLimits.get(key);
          if (!bucket) testLimits.set(key, (bucket = new Bucket(1 / 60, 3)));
          if (!bucket.take()) throw new Error("RATE_LIMITED");
          json(res, 200, {
            sent: await notify(code, seat, {
              title: "二人世界",
              body: "提醒已开启",
              url: "r/" + code,
              tag: "test",
            }),
          });
          return;
        }
        if (route.length === 2 && req.method === "DELETE") {
          manager.delete(room);
          json(res, 200, { ok: true });
          return;
        }
        if (
          route.length === 3 &&
          route[2] === "favorites" &&
          req.method === "GET"
        ) {
          json(res, 200, {
            cards: room.data.favorites.map((ids) =>
              cards.filter((c) => ids.includes(c.id)),
            ),
          });
          return;
        }
        if (
          route.length === 3 &&
          route[2] === "journal" &&
          req.method === "GET"
        ) {
          const offset = Number(
            new URL(req.url || "/", "http://localhost").searchParams.get(
              "offset",
            ) || 0,
          );
          if (!Number.isSafeInteger(offset) || offset < 0)
            throw new Error("INVALID");
          json(res, 200, {
            entries: store.journal(code, offset),
            total: store.journalCount(code),
          });
          return;
        }
        throw new Error("INVALID");
      }
      if (req.method !== "GET" && req.method !== "HEAD") {
        json(res, 405, { error: "INVALID" });
        return;
      }
      if (path === prefix && prefix) {
        res.writeHead(308, { Location: prefix + "/" });
        res.end();
        return;
      }
      if (!path.startsWith(prefix + "/")) {
        json(res, 404, { error: "ROOM_NOT_FOUND" });
        return;
      }
      const relative = decodeURIComponent(path.slice(prefix.length + 1));
      const target = resolve(web, relative || "index.html");
      if (!target.startsWith(resolve(web) + sep)) {
        json(res, 404, { error: "INVALID" });
        return;
      }
      const file =
        existsSync(target) && statSync(target).isFile()
          ? target
          : !extname(relative)
            ? resolve(web, "index.html")
            : null;
      if (!file || !existsSync(file)) {
        json(res, 404, { error: "ROOM_NOT_FOUND" });
        return;
      }
      const types: Record<string, string> = {
        ".html": "text/html; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".svg": "image/svg+xml",
        ".png": "image/png",
        ".webmanifest": "application/manifest+json",
      };
      res.writeHead(200, {
        "Content-Type": types[extname(file)] || "application/octet-stream",
        "Cache-Control": file.includes(`${sep}assets${sep}`)
          ? "public,max-age=31536000,immutable"
          : "no-cache",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy":
          "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' ws: wss:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
      });
      res.end(req.method === "HEAD" ? undefined : readFileSync(file));
    } catch (e) {
      const name = e instanceof Error ? e.message : "INVALID",
        code = (name in errors ? name : "INVALID") as ErrCode;
      json(
        res,
        code === "ROOM_NOT_FOUND"
          ? 404
          : code === "ROOM_FULL"
            ? 409
            : code === "BAD_TOKEN"
              ? 401
              : code === "RATE_LIMITED"
                ? 429
                : 400,
        { error: code, message: errors[code] },
      );
    }
  });
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 16384,
    perMessageDeflate: false,
  });
  server.on("upgrade", (req, socket, head) => {
    const path = new URL(req.url || "/", "http://localhost").pathname;
    let validOrigin = true;
    try {
      if (req.headers.origin)
        validOrigin = new URL(req.headers.origin).host === req.headers.host;
    } catch {
      validOrigin = false;
    }
    if (path !== prefix + "/ws" || !validOrigin) {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) =>
      wss.emit("connection", ws, req),
    );
  });
  wss.on("connection", (ws: WebSocket) => {
    let room: LiveRoom | undefined,
      seat: Seat | undefined,
      authenticated = false;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const delay = (fn: () => void) => {
      if (!lag) {
        fn();
        return;
      }
      const timer = setTimeout(() => {
        timers.delete(timer);
        if (ws.readyState === WebSocket.OPEN) fn();
      }, lag);
      timers.add(timer);
    };
    const send = (m: ServerMessage, disposable = false) => {
      const payloads = frames(m, randomUUID());
      if (disposable && ws.bufferedAmount > 256 * 1024) return;
      if (ws.bufferedAmount > 2 * 1024 * 1024) {
        ws.close(4000);
        return;
      }
      delay(() => {
        if (ws.readyState === WebSocket.OPEN)
          for (const payload of payloads) ws.send(payload);
      });
    };
    const peer: Peer = {
      send,
      close: (code) => {
        if (lag) setTimeout(() => ws.close(code), lag + 30);
        else ws.close(code);
      },
      lastSeen: Date.now(),
      rtt: 0,
    };
    const buckets = {
      act: new Bucket(20),
      chat: new Bucket(2),
      react: new Bucket(2),
      other: new Bucket(30),
      ink: new Bucket(40),
      cur: new Bucket(35),
      rt: new Bucket(120),
    };
    const helloDeadline = setTimeout(
      () => {
        if (!authenticated) ws.close(4000);
      },
      5000 + lag * 2,
    );
    function handle(input: unknown) {
      try {
        if (!input || typeof input !== "object") throw new Error("INVALID");
        const m = input as ClientMessage;
        if (!authenticated) {
          if (m.t !== "hello") throw new Error("BAD_TOKEN");
          if (m.v !== VERSION) throw new Error("VERSION");
          if (typeof m.code !== "string") throw new Error("INVALID");
          room = manager.require(m.code);
          seat = manager.auth(room, m.token);
          authenticated = true;
          clearTimeout(helloDeadline);
          manager.connect(room, seat, peer);
          return;
        }
        if (!room || seat === undefined || room.peers[seat] !== peer) return;
        peer.lastSeen = Date.now();
        const category =
          m.t === "stream" && ["ink", "cur", "rt"].includes(m.kind)
            ? m.kind
            : m.t === "act" || m.t === "chat" || m.t === "react"
              ? m.t
              : "other";
        if (!buckets[category].take()) {
          if (m.t === "act" && typeof m.aid === "string")
            send({ t: "ack", aid: m.aid, ok: false, err: "RATE_LIMITED" });
          else
            send({ t: "err", code: "RATE_LIMITED", msg: errors.RATE_LIMITED });
          return;
        }
        switch (m.t) {
          case "ping":
            if (!Number.isFinite(m.c) || !Number.isFinite(m.rtt))
              throw new Error("INVALID");
            peer.rtt = Math.max(0, Math.min(30000, m.rtt));
            send({ t: "pong", c: m.c, s: Date.now() });
            break;
          case "stream":
            if (
              typeof m.run !== "string" ||
              !["ink", "cur", "rt"].includes(m.kind)
            )
              throw new Error("INVALID");
            manager.stream(room, seat, m.run, m.kind, m.data);
            break;
          case "act":
            if (
              typeof m.aid !== "string" ||
              m.aid.length < 8 ||
              m.aid.length > 100
            )
              throw new Error("INVALID");
            manager.act(room, seat, m.aid, m.a, m.seq);
            break;
          case "vis":
            if (typeof m.hidden !== "boolean") throw new Error("INVALID");
            manager.visibility(room, seat, m.hidden);
            break;
          case "chat":
            if (
              typeof m.text !== "string" ||
              !m.text.trim() ||
              [...m.text].length > 200
            )
              throw new Error("INVALID");
            manager.chat(room, seat, m.text.trim());
            break;
          case "react":
            if (!["❤️", "😂", "😘", "👏", "🥺"].includes(m.e))
              throw new Error("INVALID");
            for (const p of room.peers)
              p?.send(
                {
                  t: "evt",
                  seq: room.view.seq,
                  e: { type: "react", seat, emoji: m.e },
                },
                true,
              );
            break;
          default:
            throw new Error("INVALID");
        }
      } catch (e) {
        const name = e instanceof Error ? e.message : "INVALID",
          code = (name in errors ? name : "INVALID") as ErrCode;
        send({ t: "err", code, msg: errors[code] });
        if (!authenticated) setTimeout(() => ws.close(4003), lag + 30);
      }
    }
    ws.on("message", (raw, isBinary) => {
      if (isBinary) {
        ws.close(1003);
        return;
      }
      try {
        const m = JSON.parse(raw.toString());
        delay(() => handle(m));
      } catch {
        send({ t: "err", code: "INVALID", msg: errors.INVALID });
      }
    });
    ws.on("error", () => {});
    ws.on("close", () => {
      clearTimeout(helloDeadline);
      for (const t of timers) clearTimeout(t);
      if (room && seat !== undefined) manager.disconnect(room, seat, peer);
    });
  });
  const heartbeat = setInterval(() => {
    manager.maintenance();
    matchmaking.expire();
    presence.expire();
  }, 2000);
  heartbeat.unref();
  const network = setInterval(() => {
    for (const r of manager.rooms.values()) {
      const rtt: [number, number] = [
        r.peers[0]?.rtt || 0,
        r.peers[1]?.rtt || 0,
      ];
      for (const p of r.peers)
        p?.send({ t: "net", rtt, pair: Math.round((rtt[0] + rtt[1]) / 2) });
    }
  }, 3000);
  network.unref();
  const cleanup = () => {
    for (const code of store.expire(Date.now() - 30 * 86400000)) {
      const room = manager.rooms.get(code);
      if (room) manager.delete(room);
    }
    for (const [ip, v] of limits)
      if (Date.now() - v.at > 3600000) limits.delete(ip);
    for (const [ip, v] of matchLimits)
      if (Date.now() - v.at > 3600000) matchLimits.delete(ip);
  };
  const expiration = setInterval(cleanup, 3600000);
  expiration.unref();
  cleanup();
  return {
    server,
    manager,
    store,
    notify,
    tides,
    listen: (port = options.port ?? Number(process.env.PORT || 8790)) =>
      new Promise<number>((resolvePort) =>
        server.listen(port, "127.0.0.1", () =>
          resolvePort((server.address() as { port: number }).port),
        ),
      ),
    close: async () => {
      clearInterval(tideTimer);
      clearInterval(heartbeat);
      clearInterval(network);
      clearInterval(expiration);
      for (const ws of wss.clients) ws.terminate();
      await new Promise<void>((done) => wss.close(() => done()));
      await new Promise<void>((done) => server.close(() => done()));
      manager.close();
    },
  };
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const app = createApp();
  app
    .listen()
    .then((port) =>
      console.log(
        "二人世界已启动：http://127.0.0.1:" +
          port +
          (process.env.BASE_PATH || "/"),
      ),
    );
  for (const signal of ["SIGINT", "SIGTERM"] as const)
    process.on(signal, () => {
      app.close().then(() => process.exit(0));
    });
}
