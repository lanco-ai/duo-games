import { it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

// The display font is a subset; a Chinese character missing from it falls
// back to the system font in the middle of a heading. Mirrors
// scripts/subset-font.py: rerun that script when this test fails.
const root = join(__dirname, "../..");
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return walk(p);
    return /\.tsx?$/.test(name) || name === "rules-text.json" ? [p] : [];
  });
}

it("display font subset covers every Chinese character in UI sources", () => {
  const files = ["web/src", "server", "shared"]
    .flatMap((d) => walk(join(root, d)))
    .filter(
      (p) =>
        !relative(root, p).replace(/\\/g, "/").startsWith("shared/content/"),
    );
  const have = new Set(
    readFileSync(
      join(root, "web/src/assets/fonts/duo-display.chars.txt"),
      "utf8",
    ),
  );
  const missing = new Set<string>();
  for (const f of files)
    for (const c of readFileSync(f, "utf8"))
      if (c >= "㐀" && c <= "鿿" && !have.has(c)) missing.add(c);
  expect([...missing].join("")).toBe("");
});
