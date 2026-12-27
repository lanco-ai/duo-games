import {photoUrl} from "./album";
import {landscapes} from "../../../shared/mini/album";
import { useState } from "preact/hooks";
import type { Action, RoomView, Seat } from "../../../shared/protocol";
import {
  gameOptions,
  type ExtraId,
  type GameOptions,
} from "../../../shared/games/types";
import { BASE } from "../api";
import { Calibration } from "./audio";
export default function Setup({
  id,
  room,
  seat,
  send,
  code,
  token,
  onLibrary,
}: {
  id: ExtraId;
  room: RoomView;
  seat: Seat;
  send: (a: Action) => Promise<boolean>;
  code: string;
  token: string;
  onLibrary: () => void;
}) {
  const opts = gameOptions(id, room.settings.games?.[id]),
    [uploading, setUploading] = useState(false),
    [error, setError] = useState("");
  const update = (values: GameOptions) =>
    send({
      type: "settings",
      settings: {
        ...room.settings,
        games: { ...room.settings.games, [id]: { ...opts, ...values } },
      },
    });
  const select = (
    key: string,
    label: string,
    values: [string | number, string][],
  ) => (
    <label class="setup-field">
      {label}
      <select
        aria-label={label}
        value={String(opts[key])}
        onChange={(e) =>
          void update({
            [key]:
              typeof values[0][0] === "number"
                ? Number(e.currentTarget.value)
                : e.currentTarget.value,
          })
        }
      >
        {values.map(([value, label]) => (
          <option
            value={value}
            disabled={
              (key === "map" ||
                key === "chapter" ||
                key === "level" ||
                (key === "scene" && id === "spot-difference")) &&
              [
                "couple-jump",
                "coop-kitchen",
                "survival",
                "spot-difference",
                "hide-seek",
              ].includes(id) &&
              (value === "endless"
                ? id === "couple-jump"
                  ? 5
                  : 6
                : key === "scene"
                  ? Number(value) + 1
                  : Number(value)) > (room.progress?.[id] || 1)
            }
          >
            {label}
          </option>
        ))}
      </select>
    </label>
  );
  const checks = (key: string, label: string, values: string[]) => (
    <div class="setup-checks">
      <span>{label}</span>
      <div>
        {values.map((value) => (
          <label>
            <input
              type="checkbox"
              checked={(opts[key] as string[]).includes(value)}
              onChange={(e) => {
                const next = e.currentTarget.checked
                  ? [...(opts[key] as string[]), value]
                  : (opts[key] as string[]).filter((v) => v !== value);
                if (next.length) void update({ [key]: next });
              }}
            />
            {value}
          </label>
        ))}
      </div>
    </div>
  );
  async function upload(file?: File) {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const bitmap = await createImageBitmap(file),
        scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height)),
        canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas
        .getContext("2d")!
        .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("图片处理失败"))),
          "image/jpeg",
          0.82,
        ),
      );
      if (blob.size > 2 * 1024 * 1024)
        throw new Error("这张照片有点大，请换一张或裁剪后重试。");
      const response = await fetch(BASE + "api/rooms/" + code + "/images", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "image/jpeg",
        },
        body: blob,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      await update({ image: data.imageId });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  }
  return (
    <div class="game-setup">
      <fieldset disabled={room.proposal?.by !== seat || uploading}>
        {id === "coop-kitchen" &&
          select("level", "厨房关卡", [
            ["1", "第一次约会便当"],
            ["2", "中间的吧台"],
            ["3", "火锅夜"],
            ["4", "移动餐车"],
            ["5", "纪念日蛋糕"],
            ["endless", "无尽厨房"],
          ])}
        {id === "survival" &&
          select("chapter", "恋爱章节", [
            ["1", "暧昧期"],
            ["2", "热恋期"],
            ["3", "磨合期"],
            ["4", "见家长"],
            ["5", "纪念日"],
          ])}
        {id === "spot-difference" &&
          (Number(opts.scene) === 0 ? (
            <label class="setup-field">
              图片模式
              <select aria-label="图片模式" disabled>
                <option value="easy">首关同屏教学 · 第二关起可选分屏</option>
              </select>
            </label>
          ) : (
            select("mode", "图片模式", [
              ["split", "各看一半"],
              ["easy", "同屏简单模式"],
            ])
          ))}
        {id === "spot-difference" &&
          select("scene", "场景", [
            [0, "咖啡厅"],
            [1, "电影院"],
            [2, "游乐场"],
            [3, "卧室"],
            [4, "海边"],
          ])}
        {id === "couple-ludo" &&
          select("victory", "终点规则", [
            ["coop", "一起到终点"],
            ["versus", "先到者胜"],
          ])}
        {id === "couple-ludo" &&
          select("mode", "题库", [
            ["pure", "纯爱日常"],
            ["warm", "微醺升温"],
            ["fun", "趣味惩罚"],
          ])}
        {id === "hide-seek" &&
          select("map", "藏在哪一张地图", [
            ["1", "小公寓"],
            ["2", "森林木屋"],
            ["3", "游乐园鬼屋"],
          ])}
        {id === "couple-jump" &&
          select("level", "旅程", [
            ["1", "草地"],
            ["2", "雪山"],
            ["3", "云端"],
            ["4", "星河"],
            ["endless", "无尽模式"],
          ])}
        {id === "puck-sling" &&
          select("minutes", "对局时长", [
            [2, "2 分钟"],
            [3, "3 分钟"],
            [5, "5 分钟"],
          ])}
        {id === "couple-jump" &&
          select("mode", "玩法", [
            ["relay", "轮流接力"],
            ["sync", "同步蓄力"],
          ])}
        {id === "love-slots" &&
          select("pulls", "一共拉几次", [
            [6, "6 次 · 小试手气"],
            [10, "10 次 · 标准约会"],
            [14, "14 次 · 通宵游乐园"],
          ])}
        {id === "draw-guess" && (
          <>
            {select("rounds", "轮数", [
              [4, "4 轮"],
              [6, "6 轮"],
              [8, "8 轮"],
            ])}
            {select("seconds", "每轮时长", [
              [60, "60 秒"],
              [80, "80 秒"],
              [100, "100 秒"],
            ])}
            {checks("libraries", "词库", ["日常", "恋爱", "我们的回忆"])}
          </>
        )}
        {id === "mind-meld" && (
          <>
            {select("seconds", "每轮限时", [
              [0, "不限时"],
              [30, "30 秒"],
              [60, "60 秒"],
            ])}
            {select(
              "topic",
              "联想主题",
              ["自由联想", "饮食", "性格", "回忆", "未来", "喜好"].map((x) => [
                x,
                x,
              ]),
            )}
            <p class="muted">
              选一个主题，结算时记录这个主题的合拍率；自由联想不计入雷达维度。
            </p>
          </>
        )}
        {id === "know-me" && (
          <>
            {select("mode", "玩法", [
              ["classic", "猜你了解我"],
              ["blind", "背靠背同步作答"],
            ])}
            {select("count", "题数", [
              [10, "10 题"],
              [15, "15 题"],
              [20, "20 题"],
            ])}
            {checks("categories", "分类", [
              "吃喝",
              "习惯",
              "回忆",
              "恋爱观",
              "假如",
              "未来",
            ])}
            <label class="check-line">
              <input
                type="checkbox"
                checked={!!opts.unused}
                onChange={(e) =>
                  void update({ unused: e.currentTarget.checked })
                }
              />
              只出没玩过的题
            </label>
          </>
        )}
        {id === "gomoku" && (
          <>
            <label class="check">
              <input
                type="checkbox"
                checked={!!opts.forbidden}
                onChange={(e) =>
                  void update({ forbidden: e.currentTarget.checked })
                }
              />
              黑棋禁手（三三 / 四四）
            </label>
            {select("first", "谁先下", [
              ["随机", "随机"],
              ["房主", "房主"],
              ["TA", "TA"],
            ])}
            {select("seconds", "每步限时", [
              [0, "不限时"],
              [30, "30 秒"],
              [60, "60 秒"],
            ])}
            <label class="setup-field">
              小赌约
              <input
                aria-label="小赌约"
                maxLength={20}
                value={String(opts.wager)}
                onChange={(e) => void update({ wager: e.currentTarget.value })}
              />
            </label>
            <p class="muted">
              请喝奶茶 / 洗一次碗 / 为 TA 做一顿饭，或者自己写一句。
            </p>
          </>
        )}
        {id === "red-thread" && (
          <>
            {select("level", "一起爬哪一关", [
              ["1", "相识 · 学会拉住 TA"],
              ["2", "暧昧 · 追上移动的平台"],
              ["3", "热恋 · 冰面与弹簧"],
              ["4", "相守 · 一起打开门"],
              ["endless", "∞ 无尽攀登"],
            ])}
            <p class="muted">
              左右移动，跳跃，按住「抓」。红线绷紧时，按住跳向 TA 爬。
            </p>
          </>
        )}
        {id === "puzzle-us" && (
          <>
            {select("pieces", "拼图块数", [
              [24, "24 块 · 轻松"],
              [48, "48 块 · 日常"],
              [96, "96 块 · 耐心"],
              [150, "150 块 · 挑战"],
            ])}
            <p>选择一张风景，或上传你们的合照</p>
            <div class="scene-picker">
              {[
                ...Object.entries(landscapes).map(([title,slug])=>[slug,title.split("·")[1]]),
                ["sunset", "海边日落"],
                ["sakura", "樱花"],
                ["stars", "星空"],
                ["cats", "猫咪"],
                ["city", "城市夜景"],
                ["balloons", "热气球"],
              ].map(([id, label]) => (
                <button
                  type="button"
                  aria-pressed={opts.image === "scene:" + id}
                  onClick={() => void update({ image: "scene:" + id })}
                >
                  <img src={photoUrl(id) || BASE + "scenes/" + id + ".svg"} loading="lazy" alt={label} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
            <label class="upload-photo">
              {uploading
                ? "正在处理照片…"
                : String(opts.image).startsWith("scene:")
                  ? "上传我们的照片"
                  : "✓ 已选择合照 · 换一张"}
              <input
                type="file"
                aria-label="上传拼图照片"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void upload(e.currentTarget.files?.[0])}
              />
            </label>
          </>
        )}
        {id === "heartbeat" &&
          select("difficulty", "谱面难度", [
            ["easy", "简单"],
            ["normal", "普通"],
            ["hard", "困难"],
          ])}
        {id === "heartbeat" &&
          select("track", "选择曲目", [
            ["meet", "初见 · 90 BPM"],
            ["date", "约会 · 110 BPM"],
            ["heart", "心动 · 128 BPM"],
          ])}
      </fieldset>
      {["draw-guess", "know-me"].includes(id) && (
        <button class="text-button" onClick={onLibrary}>
          {id === "draw-guess"
            ? "✎ 添加只有你们懂的回忆词"
            : "✎ 添加我们的题目"}
        </button>
      )}
      {id === "heartbeat" && (
        <>
          <p class="notice">坐在一起时，建议只开一台设备的声音，避免回声。</p>
          <Calibration />
        </>
      )}
      {error && (
        <p role="alert" class="error">
          {error}
        </p>
      )}
    </div>
  );
}
