import type { Seat } from "../../protocol";

/** The order matches the twelve card faces in the client. */
export const tarotCards = [
  { name: "愚人", meaning: "出发", image: "迎风的行囊" },
  { name: "魔术师", meaning: "创造", image: "指尖的火花" },
  { name: "女祭司", meaning: "直觉", image: "未拆的信" },
  { name: "女皇", meaning: "照料", image: "丰收的麦穗" },
  { name: "恋人", meaning: "相伴", image: "交握的手" },
  { name: "战车", meaning: "行动", image: "远行的车轮" },
  { name: "力量", meaning: "勇气", image: "靠近的狮子" },
  { name: "隐者", meaning: "独处", image: "山间的提灯" },
  { name: "命运之轮", meaning: "转机", image: "转动的罗盘" },
  { name: "星星", meaning: "希望", image: "水里的星光" },
  { name: "月亮", meaning: "想象", image: "朦胧的夜路" },
  { name: "太阳", meaning: "欢喜", image: "朝阳下的花" },
] as const;

export const tarotChapters = ["过去", "此刻", "未来"] as const;
export const tarotRounds = 6;
export const tarotPass = 3;
export const tarotLight = 2;

export interface TarotOption {
  card: number;
  text: string;
}

export interface TarotReading {
  round: number;
  asker: Seat;
  question: string;
  options: TarotOption[];
  /** Positions in the current spread, not card identifiers. */
  answer: number;
  guess: number;
  hit: boolean;
  assisted: boolean;
  interpretation: string;
  followUp: string;
}

export interface TarotView {
  round: number;
  chapter: (typeof tarotChapters)[number];
  asker: Seat;
  phase: "choose" | "reveal";
  question: string;
  options: TarotOption[];
  mine: number | null;
  locked: [boolean, boolean];
  light: number;
  removed: number | null;
  hits: number;
  streak: number;
  best: number;
  ready: [boolean, boolean];
  reading: TarotReading | null;
  history: TarotReading[];
}
