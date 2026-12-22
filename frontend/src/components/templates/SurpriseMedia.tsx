import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Volume2, VolumeX, X, Maximize2 } from "lucide-react";
import { resolveMediaUrl } from "../../api/client";
import type { MediaItem } from "../../types";

interface SurpriseMediaCardProps {
  item: MediaItem;
  index: number;
  className?: string;
  captionClassName?: string;
  fit?: "cover" | "contain";
  onVideoUnmute?: () => void;
}

export const SurpriseMediaCard: React.FC<SurpriseMediaCardProps> = ({
  item,
  index,
  className = "",
  captionClassName = "text-slate-200",
  fit = "cover",
  onVideoUnmute,
}) => {
  const [muted, setMuted] = useState(true);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const fitClass = fit === "contain" ? "object-contain bg-black/40" : "object-cover";

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45, delay: index * 0.08 }}
        className={`relative overflow-hidden ${className}`}
      >
        {item.type === "image" ? (
          <div
            onClick={() => setLightboxOpen(true)}
            className="group relative cursor-zoom-in overflow-hidden rounded-xl"
          >
            <img
              src={resolveMediaUrl(item.url)}
              alt={item.caption || `Birthday memory ${index + 1}`}
              className={`h-64 w-full ${fitClass} transition duration-500 group-hover:scale-105`}
            />
            <div className="absolute right-2.5 top-2.5 rounded-full bg-black/50 p-1.5 text-white opacity-0 transition group-hover:opacity-100">
              <Maximize2 className="h-3.5 w-3.5" />
            </div>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-xl bg-black">
            <video
              src={resolveMediaUrl(item.url)}
              autoPlay
              muted={muted}
              loop
              playsInline
              className="h-64 w-full object-cover"
            />
            <button
              type="button"
              onClick={() => {
                setMuted((prev) => {
                  const next = !prev;
                  if (!next && onVideoUnmute) onVideoUnmute();
                  return next;
                });
              }}
              aria-label={muted ? "Unmute video" : "Mute video"}
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md hover:bg-black/85 transition"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span>{muted ? "Unmute" : "Sound On"}</span>
            </button>
          </div>
        )}

        {item.caption && (
          <p className={`mt-2.5 text-center text-sm font-medium ${captionClassName}`}>
            {item.caption}
          </p>
        )}
      </motion.div>

      <AnimatePresence>
        {lightboxOpen && item.type === "image" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="absolute right-5 top-5 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
              aria-label="Close lightbox"
            >
              <X className="h-5 w-5" />
            </button>
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] max-w-4xl text-center"
            >
              <img
                src={resolveMediaUrl(item.url)}
                alt={item.caption || "Memory"}
                className="max-h-[80vh] w-auto rounded-2xl object-contain shadow-2xl"
              />
              {item.caption && (
                <p className="mt-3 text-base font-medium text-white">{item.caption}</p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
