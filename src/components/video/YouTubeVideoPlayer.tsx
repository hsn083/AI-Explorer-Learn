"use client";

import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { isYoutubeVideoId } from "@/lib/youtube";

interface YouTubePlayerErrorEvent {
  data: number;
}

interface YouTubePlayerOptions {
  width: number;
  height: number;
  videoId: string;
  playerVars: {
    autoplay: 1;
    playsinline: 1;
    rel: 0;
    origin: string;
  };
  events: {
    onError: (event: YouTubePlayerErrorEvent) => void;
    onReady: (event: { target: YouTubePlayerInstance }) => void;
    onStateChange: (event: { data: number; target: YouTubePlayerInstance }) => void;
  };
}

interface YouTubePlayerInstance {
  destroy: () => void;
  getIframe: () => HTMLIFrameElement;
  getCurrentTime: () => number;
  getDuration: () => number;
  setSize: (width: number, height: number) => void;
}

interface YouTubeApi {
  Player: new (container: HTMLElement, options: YouTubePlayerOptions) => YouTubePlayerInstance;
}

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let youtubeApiPromise: Promise<void> | null = null;

function loadYouTubeApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  if (youtubeApiPromise) return youtubeApiPromise;

  youtubeApiPromise = new Promise((resolve, reject) => {
    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousCallback?.();
      resolve();
    };

    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => {
      youtubeApiPromise = null;
      reject(new Error("The YouTube player could not be loaded. Check your connection and try again."));
    };
    document.head.appendChild(script);
  });

  return youtubeApiPromise;
}

const unavailableMessage =
  "This video is unavailable, private, deleted, or does not allow embedding. Please contact your course administrator.";

interface PlaybackProgress {
  lastPosition: number;
  duration: number;
  watchedSeconds: number;
}

export function YouTubeVideoPlayer({
  videoId,
  title,
  onProgress,
}: {
  videoId: string;
  title: string;
  onProgress?: (progress: PlaybackProgress) => void;
}) {
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(isYoutubeVideoId(videoId) ? "" : unavailableMessage);
  const playerWrapper = useRef<HTMLDivElement>(null);
  const playerContainer = useRef<HTMLDivElement>(null);
  const playerInstance = useRef<YouTubePlayerInstance | null>(null);
  const titleRef = useRef(title);
  const onProgressRef = useRef(onProgress);
  titleRef.current = title;
  onProgressRef.current = onProgress;

  useEffect(() => {
    if (!playing || error) return;
    if (!isYoutubeVideoId(videoId)) {
      setError(unavailableMessage);
      return;
    }

    let cancelled = false;
    let heartbeatTimer: number | null = null;
    let lastHeartbeatAt = 0;
    let flushProgress: (() => void) | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let resizeFallback: (() => void) | null = null;
    loadYouTubeApi()
      .then(() => {
        const wrapper = playerWrapper.current;
        if (cancelled || !wrapper || !playerContainer.current || !window.YT?.Player) return;
        const initialSize = wrapper.getBoundingClientRect();
        playerInstance.current = new window.YT.Player(playerContainer.current, {
          width: Math.round(initialSize.width),
          height: Math.round(initialSize.height),
          videoId,
          playerVars: {
            autoplay: 1,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onError: () => setError(unavailableMessage),
            onReady: (event) => {
              const resizePlayer = () => {
                const width = Math.round(wrapper.getBoundingClientRect().width);
                const height = Math.round(wrapper.getBoundingClientRect().height);
                if (width <= 0 || height <= 0) return;

                event.target.setSize(width, height);
                const iframe = event.target.getIframe();
                iframe.style.position = "absolute";
                iframe.style.top = "0";
                iframe.style.left = "0";
                iframe.style.width = `${width}px`;
                iframe.style.height = `${height}px`;
                iframe.style.maxWidth = "100%";
                iframe.style.display = "block";
                iframe.setAttribute("title", titleRef.current);
                iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
              };

              resizePlayer();
              if (typeof ResizeObserver !== "undefined") {
                resizeObserver = new ResizeObserver(resizePlayer);
                resizeObserver.observe(wrapper);
              } else {
                resizeFallback = resizePlayer;
                window.addEventListener("resize", resizeFallback);
              }
            },
            onStateChange: (event) => {
              const recordPlayback = () => {
                const now = Date.now();
                const watchedSeconds = Math.min(30, Math.floor((now - lastHeartbeatAt) / 1000));
                lastHeartbeatAt = now;
                if (watchedSeconds > 0) {
                  onProgressRef.current?.({
                    lastPosition: Math.max(0, event.target.getCurrentTime() || 0),
                    duration: Math.max(0, event.target.getDuration() || 0),
                    watchedSeconds,
                  });
                }
              };

              if (event.data === 1 && heartbeatTimer === null) {
                lastHeartbeatAt = Date.now();
                flushProgress = recordPlayback;
                heartbeatTimer = window.setInterval(recordPlayback, 15000);
              } else if (event.data !== 1 && heartbeatTimer !== null) {
                window.clearInterval(heartbeatTimer);
                heartbeatTimer = null;
                recordPlayback();
              }
            },
          },
        });
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "The YouTube player could not be loaded.");
        }
      });

    return () => {
      cancelled = true;
      if (heartbeatTimer !== null) window.clearInterval(heartbeatTimer);
      resizeObserver?.disconnect();
      if (resizeFallback) window.removeEventListener("resize", resizeFallback);
      flushProgress?.();
      playerInstance.current?.destroy();
      playerInstance.current = null;
    };
  }, [error, playing, videoId]);

  return (
    <div ref={playerWrapper} className="relative aspect-video w-full min-w-0 max-w-full overflow-hidden rounded-xl bg-slate-950">
      {error ? (
        <div role="alert" className="absolute inset-0 flex items-center justify-center bg-slate-900 p-6 text-center text-sm text-white">
          {error}
        </div>
      ) : playing ? (
        <div ref={playerContainer} className="absolute inset-0 h-full w-full" />
      ) : (
        <div
          className="absolute inset-0 flex items-center justify-center bg-slate-900 bg-cover bg-center"
          style={{ backgroundImage: `url(https://i.ytimg.com/vi/${videoId}/hqdefault.jpg)` }}
        >
          <div className="absolute inset-0 bg-slate-950/35" />
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`Play ${title}`}
            className="relative flex h-16 w-16 items-center justify-center rounded-full bg-red-600 text-white shadow-lg transition-transform hover:scale-105"
          >
            <Play className="ml-1 h-7 w-7 fill-current" />
          </button>
        </div>
      )}
    </div>
  );
}
