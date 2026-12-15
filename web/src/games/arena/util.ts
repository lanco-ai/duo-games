// Small shared pieces for the mini games that draw their own screen.
export interface ArenaProps {
  d: any;
  /** Sends a command straight away and says whether it got through. */
  send: (cmd: string, payload?: any) => Promise<boolean>;
  off: boolean;
  /** The server's clock, in ms. */
  now: () => number;
}
export const LINE = "#4a2e1d";

/** Size a canvas for the screen and return a context in logical pixels. */
export function fit(c: HTMLCanvasElement, w: number, h: number) {
  const r = Math.min(window.devicePixelRatio || 1, 2.5),
    pw = Math.round(w * r),
    ph = Math.round(h * r);
  if (c.width !== pw) c.width = pw;
  if (c.height !== ph) c.height = ph;
  const ctx = c.getContext("2d")!;
  ctx.setTransform(r, 0, 0, r, 0, 0);
  return ctx;
}

/** Outlined text in the site's display face. */
export function label(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  px: number,
  align: CanvasTextAlign = "center",
) {
  ctx.save();
  ctx.font = `${px}px "DuoDisplay", "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(3, px * 0.2);
  ctx.strokeStyle = LINE;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = "#ffd23f";
  ctx.fillText(text, x, y);
  ctx.restore();
}
