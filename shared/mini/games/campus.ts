// 华科打卡: walk around a low-poly 3D 华中科技大学 together and take a photo
// at each landmark on today's list. A photo counts when both of you stand
// at the spot at the same time.
import type { Seat } from "../../protocol";
import { idx,bad, other, pick, shuffle, together, type MiniDef, type MiniState } from "../kit";
import { LANDMARKS, START, blocked } from "../campus-map";

export const CAMPUS_TIME = 6 * 60_000,
  CAMPUS_SPOTS = 6,
  /** How close both must stand to a landmark for the photo. */
  PHOTO_R = 9,
  /** Walking speed in units per second; the screen uses the same. */
  WALK = 14;

interface CP extends MiniState {
  stamps:number;
  poses:[number,number];
  album:{id:string;pair:number[]}[];
  pos: [number[], number[]];
  seen: [number | null, number | null];
  list: string[];
  done: string[];
  start: number | null;
  over: boolean;
  last: string;
}
export const campusDuration = (s: Pick<CP, "stamps">) => CAMPUS_TIME + s.stamps * 10_000;
const cpOver = (s: CP) => s.over || s.done.length >= s.list.length;
const spot = (id: string) => LANDMARKS.find((l) => l.id === id)!;
const near = (p: number[], id: string) => Math.hypot(p[0] - spot(id).x, p[1] - spot(id).z) <= PHOTO_R;

function checkPhoto(s:CP){
  const id=s.list.find(k=>!s.done.includes(k)&&near(s.pos[0],k)&&near(s.pos[1],k));
  if(!id)return;
  const stage=Math.floor(s.done.length/2);
  if(stage&&(s.poses.includes(-1)||(s.poses[0]===s.poses[1])!==(stage===1)))return;
  if(s.poses[0]===s.done.length%3&&s.poses[1]===(s.done.length+(stage===1?0:1))%3)s.stamps++;
  s.done.push(id);s.album.push({id,pair:[...s.poses]});s.poses=[-1,-1];
  s.last="已收录 · "+spot(id).name;
}
export const campus: MiniDef<CP> = {
  id: "m-campus",
  clock: ["start", "seen"],
  init(seed) {
    const s = { r: seed } as CP;
    // The gate is always first; the rest are a fresh mix each game.
    const rest = shuffle(s, LANDMARKS.filter((l) => l.id !== "gate").map((l) => l.id));
    s.list = ["gate", ...rest.slice(0, CAMPUS_SPOTS - 1)];
    s.pos = [
      [...START[0], Math.PI],
      [...START[1], Math.PI],
    ];
    s.seen = [null, null];
    s.done = [];s.stamps=0;s.poses=[-1,-1];s.album=[];
    s.start = null;
    s.over = false;
    s.last = "";
    return s;
  },
  view(s, seat) {
    const over = cpOver(s),
      next = s.list.find((id) => !s.done.includes(id));
    return {
      status: over
        ? s.done.length >= s.list.length
          ? "全部打卡完成！"
          : "时间到"
        : s.start === null
          ? "准备…"
          : next
            ? `集合 · ${spot(next).name}　${["一起进圈","摆相同姿势","摆不同姿势"][Math.floor(s.done.length/2)]}`
            : "",
      turn: null,
      score: [s.done.length, s.done.length],
      scoreLabel: `合影 ${s.done.length} / ${s.list.length}`,
      blocks: [
        {
          b: "arena",
          kind: "campus",
          cmds: ["move","guide","pose"],
          data: {
            me: seat,poses:s.poses,album:s.album,
            pos: s.pos,
            list: s.list.map((id) => ({ ...spot(id), done: s.done.includes(id) })),
            start: s.start,
            stamps:s.stamps,dur: campusDuration(s),
            live: !over && s.start !== null,
            over,
            last: s.last,
          },
        },
      ],
    };
  },
  act(s, seat, cmd, p, now) {
    if (cpOver(s) || !["move","guide","pose"].includes(cmd)) bad();
    if (s.start !== null && now >= s.start + campusDuration(s)) {
      s.over = true;
      return;
    }
    if(cmd==="pose"){
      if(p?.n!==s.done.length||s.start===null)bad();
      s.poses[seat]=idx(p?.v,3);
      checkPhoto(s);return;
    }
    if(cmd==="guide"){
      const i=s.list.indexOf(p?.id);
      if (i<0||s.done.includes(s.list[i])) bad();
      const [id]=s.list.splice(i,1);
      s.list.unshift(id);
      return;
    }
    const x = Number(p?.x),
      z = Number(p?.z),
      a = Number(p?.a) || 0;
    if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(a) || blocked(x, z, 0.6)) bad();
    // Hold each walker to walking speed, with room for a late message.
    const prev = s.pos[seat],
      since = s.seen[seat],
      room = (since === null ? 2 : Math.max(0, now - since) / 1000) * WALK * 1.6 + 3,
      dist = Math.hypot(x - prev[0], z - prev[1]);
    if (dist > room) {
      const k = room / dist,
        nx = prev[0] + (x - prev[0]) * k,
        nz = prev[1] + (z - prev[1]) * k;
      if (!blocked(nx, nz, 0.6)) s.pos[seat] = [nx, nz, a];
    } else s.pos[seat] = [x, z, a];
    s.seen[seat] = now;
    checkPhoto(s);
  },
  tick(s, now) {
    if (cpOver(s)) return false;
    if (s.start === null) {
      s.start = now + 1500;
      return true;
    }
    if (now >= s.start + campusDuration(s)) {
      s.over = true;
      return true;
    }
    return false;
  },
  end: (s) =>
    cpOver(s)
      ? together(
          "华科打卡",
          s.done.length >= s.list.length ? "全部打卡" : `打卡 ${s.done.length} / ${s.list.length}`,
          s.done.map((id) => `📸 ${spot(id).name}`),
          { photos: s.done.length },
        )
      : null,
  bot(s, seat) {
    if (cpOver(s) || s.start === null) return null;
    const next = s.list.find((id) => !s.done.includes(id));
    if (!next) return null;
    if(s.done.length>=2&&s.poses[seat]<0)return ["pose",{v:s.done.length>=4?seat:1,n:s.done.length}];
    const p = s.pos[seat],
      t = spot(next),
      dx = t.x - p[0],
      dz = t.z - p[1],
      d = Math.hypot(dx, dz);
    if (d < 3) return null;
    const step = Math.min(d, 12),
      ux = dx / d,
      uz = dz / d;
    // Head straight there, or sidestep around a building.
    const tries = [0, 0.6, -0.6, 1.2, -1.2, 1.57, -1.57].map((turn) => {
      const c = Math.cos(turn),
        n = Math.sin(turn);
      return [p[0] + (ux * c - uz * n) * step, p[1] + (ux * n + uz * c) * step];
    });
    const ok = tries.filter(([x, z]) => !blocked(x, z, 0.6));
    if (!ok.length) return null;
    const [x, z] = ok[0] === tries[0] ? ok[0] : pick(s, ok);
    return ["move", { x, z, a: Math.atan2(-dx, -dz) }];
  },
};
