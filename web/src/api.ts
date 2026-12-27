import { localStore } from "./storage";
import type { Profile } from "../../shared/protocol";
import { ALPHABET, AVATARS, COLORS } from "../../shared/protocol";
export const BASE = import.meta.env.BASE_URL;
export const IS_PREVIEW = BASE === "/duo-preview/";
export const roomStorageKey = (suffix: string) =>
  (IS_PREVIEW ? "duo.preview." : "duo.") + suffix;
export async function api(
  path: string,
  method = "GET",
  value?: unknown,
  token?: string,
  options?: Pick<RequestInit, "keepalive">,
) {
  const response = await fetch(BASE + "api/" + path, {
    method,
    keepalive: options?.keepalive,
    headers: {
      ...(value ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: value ? JSON.stringify(value) : undefined,
  });
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("暂时连接不上服务器，请稍后重试");
  }
  if (!response.ok) throw new Error(data.message || "操作失败，请重试");
  return data;
}
export function profile(): Profile | undefined {
  try {
    return JSON.parse(localStore.getItem("duo.profile") || "null") || undefined;
  } catch {
    return undefined;
  }
}
export function remember(
  data: { code: string; token: string },
  p?: Profile,
  matched = false,
) {
  localStore.setItem(roomStorageKey("token." + data.code), data.token);
  if (matched) localStore.setItem(roomStorageKey("matched." + data.code), "1");
  if (!sideRoom(data.code))
    localStore.setItem(roomStorageKey("lastRoom"), data.code);
  if (p) localStore.setItem("duo.profile", JSON.stringify(p));
}
// A room from random matching must not replace the couple's own room as the
// one Home goes back to, as long as that own room is still on this device.
export function sideRoom(code: string) {
  if (!localStore.getItem(roomStorageKey("matched." + code))) return false;
  const own = localStore.getItem(roomStorageKey("lastRoom"));
  return (
    !!own &&
    own !== code &&
    !!localStore.getItem(roomStorageKey("token." + own))
  );
}
type Appearance = Pick<Profile, "avatar" | "color">;
export function roomAppearances(
  code: string | null,
): [Appearance | null, Appearance | null] {
  try {
    const saved = JSON.parse(
      localStore.getItem(roomStorageKey("appearances." + code)) || "null",
    );
    const valid = (p: any): Appearance | null =>
      p && AVATARS.includes(p.avatar) && COLORS.includes(p.color)
        ? { avatar: p.avatar, color: p.color }
        : null;
    return [valid(saved?.[0]), valid(saved?.[1])];
  } catch {
    return [null, null];
  }
}
export function rememberAppearances(
  code: string,
  profiles: [Profile | null, Profile | null],
) {
  localStore.setItem(
    roomStorageKey("appearances." + code),
    JSON.stringify(
      profiles.map((p) => p && { avatar: p.avatar, color: p.color }),
    ),
  );
}
export function roomLink(code: string) {
  return BASE + "r/" + code + location.search;
}
let deviceQueue: Promise<unknown> = Promise.resolve();
export function bindDevice(
  code: string,
  token: string,
  slot: "primary" | "local" = "primary",
) {
  const task = deviceQueue
    .catch(() => {})
    .then(() => api("device/bind", "POST", { code, slot }, token));
  deviceQueue = task.catch(() => {});
  return task;
}
// 换设备链接（…/r/房间码#rebind=…）：同一台服务器的任何入口都认，
// 这样从桌面打开的 App 可以粘贴 Safari 或旧地址里生成的链接接管房间。
export function transferPath(value: string): string | null {
  try {
    const url = new URL(value.trim());
    const code = url.pathname.match(
      /\/r\/([23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6})\/?$/,
    )?.[1];
    const secret = new URLSearchParams(url.hash.slice(1)).get("rebind");
    if (url.hostname !== location.hostname || !code || !secret) return null;
    return BASE + "r/" + code + "#rebind=" + encodeURIComponent(secret);
  } catch {
    return null;
  }
}
export function normalizeRoomCode(value: string): string {
  const trimmed = value.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      if (url.origin !== location.origin) return "";
      const match = url.pathname.match(
        /\/r\/([23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6})\/?$/i,
      );
      return match ? match[1].toUpperCase() : "";
    } catch {
      return "";
    }
  }
  return trimmed
    .toUpperCase()
    .replace(/[\s.·•\-]/g, "")
    .split("")
    .filter((c) => ALPHABET.includes(c))
    .join("")
    .slice(0, 6);
}
