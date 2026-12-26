// Stacked lookout at a coastal airship port. All coordinates are logical CSS pixels.
const palette = [
  ["#126392", "#60c9de", "#ffe8af", "#729fb1", "#366378", "#176284", "#ffde85"],
  ["#4b497d", "#ea7b70", "#ffe4a7", "#b87379", "#6d5477", "#544974", "#fff1bc"],
  ["#101b43", "#2e487b", "#9267a3", "#594875", "#373756", "#172c50", "#f7f6ec"],
];
export function port(c: CanvasRenderingContext2D, n: number, time: number) {
  const chapter = n < 5 ? 0 : n < 9 ? 1 : 2,
    p = palette[chapter];
  const sky = c.createLinearGradient(0, 0, 0, 284);
  sky.addColorStop(0, p[0]);
  sky.addColorStop(0.65, p[1]);
  sky.addColorStop(1, p[2]);
  c.fillStyle = sky;
  c.fillRect(0, 0, 320, 380);
  function disk(x: number, y: number, r: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  if (chapter === 2)
    for (let j = 0; j < 75; j++)
      disk(
        (j * 127) % 320,
        ((j * j * 39) % 143) + 6,
        (j % 3) * 0.43,
        "#ffffd8",
      );
  c.save();
  c.shadowColor = p[6];
  c.shadowBlur = 32;
  disk(249, 71, 26, p[6]);
  c.restore();
  c.save();
  c.globalAlpha = chapter === 2 ? 0.25 : 0.8;
  for (let i = 0; i < 6; i++) {
    const x = ((i * 173 + time * 0.003 * (1 + (i % 3))) % 480) - 90,
      y = 35 + i * 24;
    for (const [a, b, r] of [
      [0, 1, 8],
      [11, -4, 13],
      [25, 0, 9],
      [33, 3, 6],
    ])
      disk(x + a, y + b, r, "#fff8e5");
    c.fillStyle = "#fff8e5";
    c.fillRect(x - 13, y + 4, 57, 5);
  }
  c.restore();
  for (let layer = 0; layer < 2; layer++) {
    const y0 = 182 + layer * 39;
    c.beginPath();
    c.moveTo(-30, 300);
    for (let i = -1; i < 13; i++)
      c.lineTo(
        i * 31,
        y0 + Math.sin(i * 5 + layer * 4) * 30 + Math.cos(4 * i) * 11,
      );
    c.lineTo(330, 300);
    c.closePath();
    c.fillStyle = p[3 + layer];
    c.fill();
  }
  c.fillStyle = p[5];
  c.fillRect(0, 254, 320, 126);
  for (let i = 0; i < 92; i++) {
    const x = ((i * 127 + time * 0.011) % 370) - 26,
      y = 256 + ((i * i * 7) % 119);
    c.fillStyle = Math.abs(x - 249) < 23 ? "#ffe1a3a1" : "#ceffff45";
    c.fillRect(x, y, 4 + ((i * 31) % 18), 1.5);
  }
  for (let i = 0; i < 2; i++) {
    c.save();
    c.translate(55 + i * 235, 279 + i * 42);
    c.scale(i ? -0.7 : 1, i ? 0.7 : 1);
    c.fillStyle = "#fdf0ce";
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -34);
    c.lineTo(-18, -1);
    c.fill();
    c.fillStyle = "#ff956e";
    c.beginPath();
    c.moveTo(3, 0);
    c.lineTo(3, -27);
    c.lineTo(16, 0);
    c.fill();
    c.fillStyle = "#2b3444";
    c.beginPath();
    c.moveTo(-20, 2);
    c.lineTo(19, 2);
    c.lineTo(13, 9);
    c.lineTo(-13, 9);
    c.fill();
    c.restore();
  }
  // Airship with brass rigging.
  c.save();
  c.translate(
    52 + Math.sin(time * 0.00027) * 28,
    90 + Math.cos(time * 0.0007) * 4,
  );
  c.fillStyle = "#983e39";
  c.fillRect(-7, 17, 14, 7);
  c.beginPath();
  c.moveTo(-32, 0);
  c.lineTo(-40, -11);
  c.lineTo(-40, 11);
  c.fill();
  c.strokeStyle = "#704537";
  c.lineWidth = 1;
  c.strokeRect(-6, 7, 12, 11);
  for (const [y, r, color] of [
    [0, 14, "#ce5842"],
    [-3, 10, "#ffad4f"],
    [-6, 6, "#ffedba"],
  ] as const) {
    c.beginPath();
    c.ellipse(0, y, 31, r, 0, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  }
  c.restore();
}
