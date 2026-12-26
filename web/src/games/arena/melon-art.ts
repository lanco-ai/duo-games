import { DANGER, FLOOR, LEFT, RIGHT, W, H, RAD, type Point } from "./melon-sim";

const skins = [
  "#f45b77",
  "#ff7e74",
  "#be92ef",
  "#ffb13d",
  "#bce766",
  "#f56841",
  "#ffb6b8",
  "#ffda4f",
  "#ce9569",
  "#b7df92",
  "#57c994",
];
const ink = "#533241";
type Ctx = CanvasRenderingContext2D;

function oval(
  c: Ctx,
  color: string,
  x: number,
  y: number,
  rx: number,
  ry = rx,
  angle = 0,
) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}

export function jarBackdrop(c: Ctx, blade: boolean, danger: number) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, blade ? "#9ee4dd" : "#9de2f4");
  g.addColorStop(0.65, blade ? "#dcf7d4" : "#fff2c1");
  g.addColorStop(1, "#ffce9d");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  for (const [x, y] of [
    [22, 133],
    [249, 181],
    [42, 265],
  ]) {
    for (const [dx, dy, r] of [
      [0, 0, 15],
      [19, -7, 23],
      [39, 0, 14],
    ])
      oval(c, "#fffef1", x + dx, y + dy, r);
  }
  oval(c, "#ffd36a", 213, 155, 39);
  c.fillStyle = "#4ec6ca";
  c.fillRect(0, 236, W, 204);
  c.fillStyle = "#20a2ae";
  c.fillRect(0, 278, W, 180);
  for (let i = 0; i < 14; i++) {
    c.fillStyle = "#ecffef";
    c.fillRect((i * 71) % 285, 246 + i * 7, 19, 2);
  }
  c.fillStyle = "#ffce84";
  c.beginPath();
  c.moveTo(0, 356);
  c.quadraticCurveTo(124, 277, W, 358);
  c.lineTo(W, H);
  c.lineTo(0, H);
  c.fill();
  c.fillStyle = "#ff785e";
  c.beginPath();
  c.moveTo(121, 268);
  c.lineTo(152, 268);
  c.lineTo(152, 215);
  c.fill();
  c.fillStyle = "#fcfff0";
  c.beginPath();
  c.moveTo(156, 268);
  c.lineTo(179, 268);
  c.lineTo(156, 234);
  c.fill();
  c.fillStyle = "#9b5334";
  c.fillRect(116, 272, 69, 7);
  for (const [x, y] of [
    [29, 210],
    [267, 264],
  ]) {
    c.strokeStyle = "#905437";
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(x, 350);
    c.quadraticCurveTo(x + 31, y + 44, x, y);
    c.stroke();
    for (let j = 0; j < 7; j++) {
      c.save();
      c.translate(x, y);
      c.rotate(j * 0.92);
      oval(c, j % 2 ? "#348557" : "#74ac53", 26, 0, 36, 9);
      c.restore();
    }
    oval(c, "#b36a32", x, y + 6, 10);
  }
  for (let i = 0; i < 12; i++) {
    c.fillStyle = i % 2 ? "#fff1cf" : "#ff815b";
    c.fillRect(i * 25, 30, 25, 10);
    oval(c, c.fillStyle as string, i * 25 + 12, 40, 13, 7);
  }
  c.beginPath();
  c.roundRect(LEFT, DANGER - 12, RIGHT - LEFT, FLOOR - DANGER + 12, 14);
  c.fillStyle = blade ? "#082d4260" : "#fffce950";
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = "#ffffffae";
  c.stroke();
  c.fillStyle = "#ffffffa6";
  c.fillRect(14, 111, 4, 85);
  c.fillRect(14, 202, 4, 14);
  c.save();
  c.setLineDash([6, 5]);
  c.strokeStyle = danger > 0 ? "#cc1e41" : "#d57a6d";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(LEFT, DANGER);
  c.lineTo(RIGHT, DANGER);
  c.stroke();
  c.restore();
  if (danger > 0) {
    c.fillStyle = "#ff355733";
    c.fillRect(LEFT, 0, RIGHT - LEFT, DANGER);
    c.fillStyle = "#d33955";
    c.fillRect(LEFT, DANGER - 3, (RIGHT - LEFT) * Math.min(1, danger / 2), 5);
  }
}

// Each fruit is a little character. Work in a common unit circle, so
// its rind, seeds and expression stay legible at different sizes.
export function fruit(
  c: Ctx,
  x: number,
  y: number,
  lv: number,
  r = RAD[lv],
  cut = false,
) {
  c.save();
  c.translate(x, y);
  c.scale(r / 30, r / 30);
  const u = Math.max(0.9, 45 / r);
  if (cut) oval(c, "#27d9c3", 0, 0, 35);
  oval(c, skins[lv], 0, 0, 29);
  c.save();
  c.clip();
  oval(c, "#702e4a24", 0, 25, 28, 8);
  if (lv === 2) {
    for (const [x, y] of [
      [-16, -10],
      [5, -16],
      [19, -5],
      [-7, 19],
      [9, 14],
    ])
      oval(c, "#8854c15e", x, y, 11);
  } else if (lv === 4 || lv === 8) {
    oval(c, lv === 4 ? "#e4fa8d" : "#ffefd8", 0, 0, 23);
    if (lv === 4)
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        oval(c, "#597332", 17 * Math.sin(a), 17 * Math.cos(a), 1.1, 2, -a);
      }
  } else if (lv === 9 || lv === 10 || lv === 7) {
    c.strokeStyle = lv === 10 ? "#238160" : lv === 9 ? "#88bb79" : "#eda33e";
    c.lineWidth = lv === 10 ? 4 : 1.5;
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.moveTo(7 * i, -31);
      if (lv === 7) {
        c.lineTo(i * 22 + 27, 31);
        c.moveTo(-7 * i, -31);
        c.lineTo(-i * 22 - 27, 31);
      } else c.bezierCurveTo(16 * i, -17, 16 * i, 17, 7 * i, 31);
      c.stroke();
    }
  } else if (lv === 1 || lv === 3) {
    for (const [dx, dy] of [
      [-17, 11],
      [17, 11],
      [7, -12],
      [-5, 21],
      [9, 19],
    ])
      oval(c, "#ffefa6", dx, dy, 1.5, lv === 1 ? 3 : 1.5);
  } else if (lv === 6) {
    c.beginPath();
    c.arc(-11, 0, 18, -1.5, -0.5);
    c.lineWidth = 2;
    c.strokeStyle = "#d87786";
    c.stroke();
  }
  oval(c, "#ffffffad", -13, -14, 8, 4, -0.66);
  c.restore();
  c.beginPath();
  c.arc(0, 0, 29, 0, Math.PI * 2);
  c.lineWidth = u;
  c.strokeStyle = ink;
  c.stroke();
  const leafy = lv !== 2 && lv !== 4 && lv !== 8;
  if (leafy) {
    for (const side of [-1, 1]) {
      oval(
        c,
        side === 1 ? "#8fd24a" : "#479960",
        side * 7,
        -27,
        10,
        4,
        side * 0.52,
      );
      c.strokeStyle = ink;
      c.lineWidth = u * 0.72;
      c.stroke();
    }
  }
  for (const side of [-1, 1]) {
    oval(c, "#ff7e87", side * 14, 7, 5, 2.6);
    oval(c, ink, side * 10, 1, 2.9, 4.2);
    oval(c, "white", side * 10 - 0.5, -0.6, 1);
  }
  c.strokeStyle = ink;
  c.lineWidth = Math.max(2, u);
  c.lineCap = "round";
  c.beginPath();
  c.arc(0, 5, 4, 0, Math.PI);
  c.stroke();
  c.restore();
}

export interface Burst extends Point {
  lv: number;
  at: number;
  slice: boolean;
}

export function burst(c: Ctx, b: Burst, age: number) {
  c.save();
  c.translate(b.x, b.y);
  c.globalAlpha = Math.min(1, (1 - age) * 2);
  if (b.slice) {
    const r = RAD[b.lv];
    for (const side of [-1, 1]) {
      c.save();
      c.translate(side * (5 + age * 44), age * age * 108 - age * 105);
      c.rotate(side * age * 2.3);
      c.scale(side, 1);
      c.beginPath();
      c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
      c.closePath();
      c.fillStyle = skins[b.lv];
      c.fill();
      c.lineWidth = 1.6;
      c.strokeStyle = ink;
      c.stroke();
      oval(c, "#fff4ca", 2, 0, r * 0.25, r * 0.94);
      oval(c, b.lv === 10 ? "#ff5665" : skins[b.lv], 2, 0, r * 0.2, r * 0.76);
      c.restore();
    }
  }
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      dist = RAD[b.lv] * 0.55 + (i % 2 ? 32 : 56) * age;
    oval(
      c,
      i % 2 ? skins[b.lv] : "#fff7b9",
      Math.cos(a) * dist,
      Math.sin(a) * dist + age * age * 35 - age * 34,
      4 * (1 - age),
      7 * (1 - age),
      a + Math.PI / 2,
    );
  }
  c.restore();
}

export function bladeTrail(c: Ctx, points: Point[]) {
  if (!points.length) return;
  c.save();
  c.lineJoin = c.lineCap = "round";
  c.beginPath();
  for (const p of points) c.lineTo(p.x, p.y);
  c.strokeStyle = "#12b59bc9";
  c.lineWidth = 9;
  c.stroke();
  c.strokeStyle = "#fff";
  c.lineWidth = 3;
  c.stroke();
  const end = points[points.length - 1];
  oval(c, "#fff", end.x, end.y, 5);
  c.restore();
}
