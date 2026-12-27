import type { GameResult } from "../../../shared/protocol";
import hills from "../assets/album/story1.webp";
import festival from "../assets/album/story2.webp";
import summer from "../assets/album/story3.webp";
import evening from "../assets/album/story4.webp";

// Each illustrated spread has two columns and two rows. The card and
// export share the same art direction and source rectangle.
const spreads = [hills, festival, summer, evening];
const scenes = [
  [
    "#0d686d",
    "m-tug m-stopwatch m-quickdraw m-rps m-morra m-predict m-whack m-capturego m-breakthrough m-memory",
  ],
  [
    "#534592",
    "m-lights m-samewave m-wavelength mind-meld red-thread m-meld m-simon",
  ],
  [
    "#93421f",
    "m-connect4 m-fadettt gomoku m-boxes m-connect6 m-ultimate m-morris m-jungle m-darkchess m-checkers m-kalah m-reversi m-quarto",
  ],
  ["#ac4051", "coop-kitchen m-candy m-mathrace m-24"],
  ["#703570", "heartbeat m-pat7 m-hotpotato m-stroop m-schulte"],
  [
    "#306a43",
    "m-mazeduo m-lock my-eyes m-onestroke m-arrows m-bomb hide-seek m-cattrap",
  ],
  [
    "#945026",
    "m-slider puzzle-us m-sudoku m-hanoi m-twentyq m-taboo m-bulls m-tiles m-blockduo m-2048 m-numbomb m-packing",
  ],
  ["#285b96", "puck-sling heart-bounce"],
  ["#247356", "m-pipes m-flowers m-spot m-compliment m-campus"],
  ["#146d77", "m-snake m-melon m-pig"],
  [
    "#683c87",
    "m-liar m-shutbox m-yacht m-blackjack m-oldmaid m-gofish m-auction m-sevens m-crazy8 love-slots",
  ],
  ["#a34842", "m-stack couple-jump couple-ludo m-dateveto"],
  ["#935126", "m-never know-me talk-cards survival m-madlibs m-story"],
  ["#126678", "tide-chess m-isolation m-treasure m-coins m-sweeper"],
  [
    "#3e659c",
    "m-emojiguess draw-guess m-wordchain m-hanzi spot-difference m-pixeltrace m-nonogram",
  ],
  ["#3c6579", ""],
];
const byGame = new Map(
  scenes.flatMap(([, ids], i) =>
    ids
      .split(" ")
      .filter(Boolean)
      .map((id) => [id, i] as const),
  ),
);
const rated = new Set([
  "coop-kitchen",
  "couple-jump",
  "hide-seek",
  "spot-difference",
  "survival",
  "couple-ludo",
  "heart-bounce",
]);

export function artwork(id: string, result: GameResult) {
  const { stats, aborted } = result;
  const stars =
    rated.has(id) && !aborted && Number.isInteger(stats.stars)
      ? stats.stars
      : null;
  const missed =
    !!aborted ||
    stats.won === 0 ||
    stats.success === 0 ||
    stars === 0 ||
    stats.done === 0 ||
    stats.out === 0 ||
    stats.clear === 0;
  const i = missed ? 15 : (byGame.get(id) ?? 0);
  return {
    src: spreads[Math.floor(i / 4)],
    x: i % 2,
    y: (i >> 1) % 2,
    color: scenes[i][0],
    stars,
    missed,
  };
}

export function keepsake(
  image: HTMLImageElement,
  game: string,
  result: GameResult,
  names: string[],
  art: ReturnType<typeof artwork>,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 1200;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#fffaf0";
  c.fillRect(0, 0, 960, 1200);
  c.strokeStyle = "#c3a573";
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(24, 24, 912, 1152, 38);
  c.stroke();
  c.save();
  c.beginPath();
  c.roundRect(42, 42, 876, 579, 28);
  c.clip();
  const w = image.naturalWidth / 2,
    h = image.naturalHeight / 2;
  c.drawImage(
    image,
    w * art.x + 3,
    h * art.y + 3,
    w - 6,
    h - 6,
    42,
    42,
    876,
    579,
  );
  c.restore();
  c.textAlign = "center";
  c.textBaseline = "middle";
  function line(
    text: string,
    y: number,
    size: number,
    color: string,
    display = false,
  ) {
    const type = display
      ? '"DuoLatin","DuoDisplay",sans-serif'
      : '"Microsoft YaHei",sans-serif';
    c.font = size + "px " + type;
    const scaled = Math.min(
      size,
      Math.floor((size * 808) / Math.max(1, c.measureText(text).width)),
    );
    c.font = scaled + "px " + type;
    c.fillStyle = color;
    c.fillText(text, 480, y, 810);
  }
  const { label, value } = result.primary;
  const header = label === game ? game : game + "  ·  " + label;
  line("✦    " + header + "    ✦", 710, 44, "#916534", true);
  line(value, 826, 108, art.color, true);
  line(names.join("   ♥   "), 962, 40, "#493d36");
  c.fillStyle = "#cab58e";
  c.fillRect(295, 1035, 370, 2);
  line(
    "二人世界   ·   " +
      new Date(result.endedAt ?? Date.now()).toLocaleDateString("zh-CN"),
    1100,
    30,
    "#836948",
  );
  return canvas.toDataURL("image/png");
}
