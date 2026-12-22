import React from "react";
import type { PublicWishData, TimelineChapter, WishCustomization } from "../../types";
import { StoryPlayer } from "./StoryPlayer";

interface SurpriseExperienceProps {
  wish: PublicWishData;
  customization?: Partial<WishCustomization> | null;
  startOpened?: boolean;
  initialChapterIndex?: number;
  externalElapsedSec?: number | null;
  autoPlay?: boolean;
  hideBuiltInTransport?: boolean;
  onActiveChapterChange?: (index: number, chapter: TimelineChapter) => void;
  onProgressChange?: (elapsedSec: number, totalSec: number) => void;
  onPlayingChange?: (playing: boolean) => void;
}

/**
 * Renders the unified StoryPlayer directly so every template opens on its
 * mandatory genre-styled Opening Gate slide before the birthday wish chapters.
 */
export const SurpriseExperience: React.FC<SurpriseExperienceProps> = ({
  wish,
  customization,
  initialChapterIndex,
  externalElapsedSec = null,
  autoPlay = true,
  hideBuiltInTransport = false,
  onActiveChapterChange,
  onProgressChange,
  onPlayingChange,
}) => {
  return (
    <StoryPlayer
      wish={wish}
      customization={customization}
      initialChapterIndex={initialChapterIndex}
      externalElapsedSec={externalElapsedSec}
      autoPlay={autoPlay}
      hideBuiltInTransport={hideBuiltInTransport}
      onActiveChapterChange={onActiveChapterChange}
      onProgressChange={onProgressChange}
      onPlayingChange={onPlayingChange}
    />
  );
};
