"use client";

import { useId, useState } from "react";
import { youtubeWatchUrl } from "@/lib/youtube";
import type { ChatBlock } from "../chatBlocks";
import styles from "./ChatBlocks.module.css";

export function DemoVideo({ project, demo }: Extract<ChatBlock, { kind: "demo" }>) {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const playerId = useId();
  const title = `${project.title} demo`;
  const videoUrl = demo.kind === "youtube" ? youtubeWatchUrl(demo.videoId) : demo.url;

  return (
    <section className={styles.block} aria-label={title}>
      <div className={styles.actions}>
        <button
          className={styles.play}
          type="button"
          aria-expanded={playing}
          aria-controls={playerId}
          onClick={() => {
            setFailed(false);
            setPlaying(!playing);
          }}
        >
          {playing ? "Hide player" : "Play demo"}
          <span className={styles.visuallyHidden}> for {project.title}</span>
        </button>
        <a className={styles.link} href={videoUrl} target="_blank" rel="noopener noreferrer">
          {demo.kind === "youtube" ? "Open on YouTube" : "Open video"}
          <span className={styles.visuallyHidden}> for {project.title}</span>
        </a>
      </div>
      <div id={playerId} hidden={!playing}>
        {playing && (demo.kind === "youtube" ? (
          <iframe
            className={styles.player}
            src={`https://www.youtube-nocookie.com/embed/${demo.videoId}?autoplay=1&playsinline=1`}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          // Uploaded demos do not provide captions through the existing project editor.
          // eslint-disable-next-line jsx-a11y/media-has-caption
          <video
            className={styles.player}
            src={demo.url}
            aria-label={title}
            autoPlay
            controls
            playsInline
            onError={() => {
              setFailed(true);
              setPlaying(false);
            }}
          />
        ))}
      </div>
      {failed && <p className={styles.note} role="status">The demo couldn’t play here. Try opening the video directly.</p>}
    </section>
  );
}
