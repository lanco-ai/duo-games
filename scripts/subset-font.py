"""Subset the two display fonts (both SIL OFL 1.1).

Ma Shan Zheng (brush kai) covers the Chinese characters the UI code uses, for
the hand-drawn look; Patrick Hand covers ASCII so digits and Latin letters
match it.

Characters come from every UI-facing source: web/src, server/, and shared/
except the large content banks in shared/content (words, questions, cards,
survival and ludo text), which the UI shows in the system body font. The unit
test tests/unit/font-subset.test.ts fails when a new UI character is missing,
so rerun this script whenever it does.

Regenerate just the small entry face from the checked-in display file with
python scripts/subset-font.py --entry-only.

Usage: python3 -m venv /tmp/fontenv && /tmp/fontenv/bin/pip install fonttools brotli
       /tmp/fontenv/bin/python scripts/subset-font.py MaShanZheng-Regular.ttf
The first argument may also be a folder of the @fontsource/ma-shan-zheng
woff2 slices (npm pack @fontsource/ma-shan-zheng; use package/files).
Latin: pyftsubset patrick-hand-latin-400-normal.woff2 --unicodes=U+0020-007E,U+00B7,U+2022
  --flavor=woff2 --output-file=web/src/assets/fonts/duo-latin.woff2
Sources: https://github.com/google/fonts/tree/main/ofl/mashanzheng
         https://github.com/google/fonts/tree/main/ofl/patrickhand
"""
import pathlib, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
EXTRA = "，。！？：；、「」…—·（）《》“”‘’～♥♡★☆✓×＋－"


def ui_sources():
    files = [*ROOT.glob("web/src/**/*.ts"), *ROOT.glob("web/src/**/*.tsx"),
             *ROOT.glob("server/**/*.ts"), *ROOT.glob("shared/**/*.ts"),
             ROOT / "shared/mini/rules-text.json"]
    return sorted(p for p in files if "shared/content/" not in p.as_posix())


def ui_chars():
    text = "".join(p.read_text(encoding="utf-8") for p in ui_sources())
    return sorted({c for c in text if "㐀" <= c <= "鿿"} | set(EXTRA))


def merged_source(folder, chars, tmp):
    """Merge only the fontsource slices that hold the characters we need."""
    from fontTools.merge import Merger
    from fontTools.ttLib import TTFont
    from fontTools import subset
    want = {ord(c) for c in chars}
    parts = []
    for i, f in enumerate(sorted(pathlib.Path(folder).glob("*-400-normal.woff2"))):
        font = TTFont(f)
        hit = want & set(font.getBestCmap())
        if not hit:
            continue
        opts = subset.Options(layout_features=["*"], notdef_outline=True)
        sub = subset.Subsetter(opts)
        sub.populate(unicodes=hit)
        sub.subset(font)
        font.flavor = None
        out = pathlib.Path(tmp) / f"part{i}.ttf"
        font.save(out)
        parts.append(str(out))
    merged = Merger().merge(parts)
    path = pathlib.Path(tmp) / "merged.ttf"
    merged.save(path)
    return path


# Keep first paint independent of the large in-game CJK subset. Missing
# characters (such as a nickname) fall through to the same full display face.
ENTRY_TITLES = (
    "二人世界半途岛潮汐棋命运塔罗动物酒馆"
    "先认识一下你挑个游戏，一起玩邀你来随机匹配正在寻找一起玩的伙伴…"
    "合作扫雷正在重新连接…已连接断开房间"
)


def make_entry_font(folder):
    from fontTools import subset
    from fontTools.ttLib import TTFont

    font = TTFont(folder / "duo-display.woff2", recalcTimestamp=False)
    small = subset.Subsetter(options=subset.Options(layout_features=["*"]))
    small.populate(text=ENTRY_TITLES)
    small.subset(font)
    font.save(folder / "duo-entry.woff2")


out = ROOT / "web/src/assets/fonts"
if sys.argv[1:] == ["--entry-only"]:
    make_entry_font(out)
    sys.exit(0)

chars = ui_chars()
(out / "duo-display.chars.txt").write_text("".join(chars), encoding="utf-8")
tool = pathlib.Path(sys.executable).with_name("pyftsubset")
with tempfile.TemporaryDirectory() as tmp:
    src = pathlib.Path(sys.argv[1])
    if src.is_dir():
        src = merged_source(src, chars, tmp)
    subprocess.run([str(tool), str(src), "--text-file=" + str(out / "duo-display.chars.txt"),
                    "--flavor=woff2", "--layout-features=*",
                    "--output-file=" + str(out / "duo-display.woff2")], check=True)
make_entry_font(out)
print(len(chars), "glyphs ->", (out / "duo-display.woff2").stat().st_size, "bytes")
if len(sys.argv) > 2:
    from fontTools.ttLib import TTFont
    from fontTools.varLib import instancer
    bold = out / "fredoka-bold.ttf"
    instancer.instantiateVariableFont(TTFont(sys.argv[2]), {"wght": 650, "wdth": 100}).save(bold)
    subprocess.run([str(tool), str(bold), "--unicodes=U+0020-007E,U+00B7,U+2022",
                    "--flavor=woff2", "--layout-features=*",
                    "--output-file=" + str(out / "duo-latin.woff2")], check=True)
    bold.unlink()
    print("latin ->", (out / "duo-latin.woff2").stat().st_size, "bytes")
