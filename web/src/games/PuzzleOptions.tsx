import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { landscapes } from "../../../shared/mini/album";
import type { GameOptions } from "../../../shared/games/types";
import { BASE } from "../api";
import { photoUrl } from "./album";
import { usePicture } from "./image";

const scenes: [string, string][] = [
  ...Object.entries(landscapes).map(([name, slug]): [string, string] => [
    slug,
    name.split("·")[1],
  ]),
  ["sunset", "海边日落"],
  ["sakura", "樱花"],
  ["stars", "星空"],
  ["cats", "猫咪"],
  ["city", "城市夜景"],
  ["balloons", "热气球"],
];
const sizes = [
  [24, "轻松"],
  [48, "日常"],
  [96, "耐心"],
  [150, "挑战"],
] as const;

async function preparePhoto(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  try {
    canvas
      .getContext("2d")!
      .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  } finally {
    bitmap.close();
  }
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("图片处理失败"))),
      "image/jpeg",
      0.82,
    ),
  );
}

function Thumbnail({
  id,
  code,
  token,
  name,
}: {
  id: string;
  code: string;
  token: string;
  name: string;
}) {
  const { image, error } = usePicture(id, code, token);
  return image ? (
    <img alt={name} src={image.src} />
  ) : (
    <small role="status">{error || "加载中…"}</small>
  );
}

export function PuzzleOptions({
  options,
  code,
  token,
  mode,
  pending,
  update,
  onUploading,
}: {
  options: GameOptions;
  code: string;
  token: string;
  mode: "partner" | "confirmed" | "edit";
  pending: boolean;
  update: (values: GameOptions) => Promise<boolean>;
  onUploading: (pending: boolean) => void;
}) {
  const canChoose = mode === "edit";
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<AbortController>();
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLFieldSetElement>(null);
  const id = String(options.image);
  const title =
    scenes.find(([slug]) => id === "scene:" + slug)?.[1] || "我们的合照";
  const size = Number(options.pieces);
  const difficulty = sizes.find(([n]) => n === size)?.[1];

  useLayoutEffect(
    () => () => {
      if (request.current) {
        request.current.abort();
        request.current = undefined;
        onUploading(false);
      }
    },
    [onUploading],
  );

  function showChoices(visible: boolean) {
    setOpen(visible);
    requestAnimationFrame(() => {
      const root = panel.current;
      if (!root) return;
      if (visible) {
        root.scrollIntoView({ block: "start" });
      } else {
        toggle.current?.focus({ preventScroll: true });
        const body = root.closest(".sheet-body");
        if (body) body.scrollTop = 0;
        root.scrollIntoView({ block: "nearest" });
      }
    });
  }

  async function upload(file: File) {
    const controller = new AbortController();
    request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 30000);
    onUploading(true);
    setUploading(true);
    setError("");
    try {
      const blob = await preparePhoto(file);
      if (blob.size > 2 * 1024 * 1024) {
        setError("照片太大了，请裁剪后再试。");
        return;
      }
      const response = await fetch(BASE + "api/rooms/" + code + "/images", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "image/jpeg",
        },
        body: blob,
        signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "上传失败，请重新选图。");
        return;
      }
      clearTimeout(timeout);
      if (controller.signal.aborted) return;
      if (await update({ image: data.imageId })) showChoices(false);
    } catch {
      if (request.current === controller) {
        setError(
          controller.signal.aborted
            ? "上传超时，请重新选图。"
            : "无法上传，请检查照片或网络。",
        );
      }
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) {
        request.current = undefined;
        setUploading(false);
        onUploading(false);
      }
    }
  }

  return (
    <fieldset class="photo-setup" ref={panel} disabled={uploading || pending}>
      <div class="photo-selection">
        <Thumbnail key={id} id={id} name={title} code={code} token={token} />
        <div>
          <strong role="status">{title}</strong>
          {canChoose ? (
            <select
              aria-label="拼图块数"
              value={String(size)}
              onChange={(e) =>
                void update({ pieces: Number(e.currentTarget.value) })
              }
            >
              {sizes.map(([n, label]) => (
                <option value={n} key={n}>
                  {n} 块 · {label}
                </option>
              ))}
            </select>
          ) : (
            <span role="status">
              {mode === "confirmed" ? "已确认" : "TA 选了"} {size} 块 ·{" "}
              {difficulty}
            </span>
          )}
        </div>
      </div>
      {mode === "confirmed" && (
        // The server clears readiness on a settings update. Keep the preview
        // read-only until the room has actually accepted the change.
        <button
          type="button"
          class="secondary"
          onClick={() => {
            setOpen(false);
            setError("");
            void update({});
          }}
        >
          撤回准备，重新选图
        </button>
      )}
      {canChoose && (
        <>
          <div class="photo-actions">
            <button
              ref={toggle}
              type="button"
              aria-expanded={open}
              onClick={() => showChoices(!open)}
            >
              {open ? "收起图库" : "换张图"}
            </button>
            <label class="upload-photo">
              {uploading
                ? "正在上传…"
                : id.startsWith("scene:")
                  ? "上传合照"
                  : "已选择合照 · 换一张"}
              <input
                type="file"
                aria-label="上传拼图照片"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.currentTarget.files?.[0];
                  e.currentTarget.value = "";
                  if (file && !pending && !request.current) void upload(file);
                }}
              />
            </label>
          </div>
          {error && (
            <p role="alert" class="error">
              {error}
            </p>
          )}
          {open && (
            <div class="scene-picker" role="group" aria-label="选择拼图">
              {scenes.map(([slug, label]) => (
                <button
                  key={slug}
                  type="button"
                  aria-pressed={id === "scene:" + slug}
                  onClick={async () => {
                    if (
                      id === "scene:" + slug ||
                      (await update({ image: "scene:" + slug }))
                    ) {
                      setError("");
                      showChoices(false);
                    }
                  }}
                >
                  <img
                    src={photoUrl(slug) || BASE + "scenes/" + slug + ".svg"}
                    alt=""
                  />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </fieldset>
  );
}
