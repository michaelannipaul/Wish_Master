import React, { useRef, useState } from "react";
import { UploadCloud, X, Film, Image as ImageIcon, AlertCircle } from "lucide-react";
import { mediaApi, extractApiError, resolveMediaUrl } from "../api/client";
import type { MediaItem } from "../types";

interface MemoriesUploaderProps {
  items: MediaItem[];
  onChange: (items: MediaItem[]) => void;
  maxItems?: number;
}

const MAX_VIDEO_SECONDS = 10;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_VIDEO_BYTES = 12 * 1024 * 1024; // 12 MB

function getVideoDurationSeconds(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const duration = video.duration;
      URL.revokeObjectURL(objectUrl);
      resolve(duration);
    };
    video.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read video metadata."));
    };
    video.src = objectUrl;
  });
}

export const MemoriesUploader: React.FC<MemoriesUploaderProps> = ({
  items,
  onChange,
  maxItems = 5,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toastError, setToastError] = useState<string | null>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setToastError(null);

    const remainingSlots = maxItems - items.length;
    if (remainingSlots <= 0) {
      setToastError(`You can upload up to ${maxItems} memories.`);
      return;
    }

    const filesToProcess = Array.from(fileList).slice(0, remainingSlots);
    setUploading(true);
    const uploaded: MediaItem[] = [];

    try {
      for (const file of filesToProcess) {
        const isVideo = file.type.startsWith("video/") || /\.(mp4|webm)$/i.test(file.name);
        if (isVideo) {
          if (file.size > MAX_VIDEO_BYTES) {
            setToastError("Please keep videos under 12 MB.");
            continue;
          }
          const duration = await getVideoDurationSeconds(file);
          if (duration > MAX_VIDEO_SECONDS) {
            setToastError("Please keep videos under 10 seconds");
            continue;
          }
        } else if (file.size > MAX_IMAGE_BYTES) {
          setToastError("Please keep images under 5 MB.");
          continue;
        }
        const mediaItem = await mediaApi.upload(file);
        uploaded.push(mediaItem);
      }
      if (uploaded.length > 0) {
        onChange([...items, ...uploaded]);
      }
    } catch (err) {
      setToastError(extractApiError(err));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const updateCaption = (index: number, caption: string) => {
    const next = items.map((item, i) => (i === index ? { ...item, caption } : item));
    onChange(next);
  };

  const removeItem = (index: number) => {
    onChange(items.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          Memories ({items.length}/{maxItems} Photos or ≤10s Videos)
        </label>
      </div>

      {toastError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{toastError}</span>
        </div>
      )}

      {items.length < maxItems && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition ${
            dragging
              ? "border-pink-400 bg-pink-500/15"
              : "border-white/20 bg-white/[0.03] hover:border-pink-400/60 hover:bg-white/[0.06]"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.webp,.mp4,.webm"
            className="hidden"
            onChange={(e) => void handleFiles(e.target.files)}
          />
          <UploadCloud className="mx-auto h-8 w-8 text-pink-400" />
          <p className="mt-2 text-sm font-medium text-white">
            {uploading ? "Uploading memories..." : "Drag & drop photos or short videos here"}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            JPG, PNG, WEBP, or MP4/WEBM (max 10 seconds per video)
          </p>
        </div>
      )}

      {items.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((item, idx) => (
            <div
              key={`${item.url}-${idx}`}
              className="relative rounded-xl border border-white/15 bg-white/5 p-2.5 space-y-2"
            >
              <button
                type="button"
                onClick={() => removeItem(idx)}
                aria-label="Remove memory"
                className="absolute right-3 top-3 z-10 rounded-full bg-black/70 p-1 text-white hover:bg-rose-500 transition"
              >
                <X className="h-3.5 w-3.5" />
              </button>

              <div className="relative h-32 overflow-hidden rounded-lg bg-black">
                {item.type === "image" ? (
                  <img
                    src={resolveMediaUrl(item.url)}
                    alt={item.caption || "Memory preview"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <video
                    src={resolveMediaUrl(item.url)}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="h-full w-full object-cover"
                  />
                )}
                <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-md bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white">
                  {item.type === "image" ? (
                    <ImageIcon className="h-3 w-3" />
                  ) : (
                    <Film className="h-3 w-3" />
                  )}
                  {item.type}
                </span>
              </div>

              <input
                type="text"
                maxLength={120}
                value={item.caption ?? ""}
                onChange={(e) => updateCaption(idx, e.target.value)}
                placeholder="Optional short caption..."
                className="glass-input py-1.5 text-xs"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
