import { useEffect, useRef, useState } from 'react';
import { loadYouTubeIframeApi, type YTPlayer } from '../lib/youtubeApi';

const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
const PROGRESS_REPORT_INTERVAL_MS = 15_000;

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds)) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0');
  return `${m}:${s}`;
}

// Fullscreen API support varies just enough (older Safari still ships only the
// webkit-prefixed methods) that a couple of narrow interface extensions are
// simpler and safer than reaching for `any` at every call site.
interface FullscreenCapableElement extends HTMLDivElement {
  webkitRequestFullscreen?: () => void;
}
interface FullscreenCapableDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
}

function isDocFullscreen(): boolean {
  const doc = document as FullscreenCapableDocument;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

function ExpandIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9M20.25 20.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
    </svg>
  );
}

function CompressIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5M15 15l5.25 5.25" />
    </svg>
  );
}

interface VideoPlayerProps {
  youtubeId: string;
  watermarkLabel: string;
  initialSeekSeconds?: number;
  onProgress: (positionSeconds: number, duration: number) => void;
}

export default function VideoPlayer({
  youtubeId,
  watermarkLabel,
  initialSeekSeconds = 0,
  onProgress,
}: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const pollIntervalRef = useRef<number | null>(null);
  const reportIntervalRef = useRef<number | null>(null);
  const watermarkIntervalRef = useRef<number | null>(null);
  // Always-current reference to the latest onProgress prop, so the ENDED
  // handler below (registered once, inside the youtubeId effect) never calls
  // a stale closure.
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;

  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [qualities, setQualities] = useState<string[]>([]);
  const [quality, setQuality] = useState('default');
  const [watermarkPos, setWatermarkPos] = useState({ top: 10, left: 10 });
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    let destroyed = false;

    loadYouTubeIframeApi().then((YT) => {
      if (destroyed || !mountRef.current) return;

      playerRef.current = new YT.Player(mountRef.current, {
        videoId: youtubeId,
        playerVars: {
          controls: 0,
          disablekb: 1,
          modestbranding: 1,
          rel: 0,
          iv_load_policy: 3,
          fs: 0,
          playsinline: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            // The IFrame API replaces our mount div with its own <iframe>,
            // discarding any classes we'd put on that div — it ships with
            // fixed pixel dimensions (640x390) instead of filling the
            // parent. Style the real iframe directly once it exists.
            const iframe = event.target.getIframe();
            iframe.style.position = 'absolute';
            iframe.style.inset = '0';
            iframe.style.width = '100%';
            iframe.style.height = '100%';
            iframe.style.pointerEvents = 'none';

            if (initialSeekSeconds > 0) event.target.seekTo(initialSeekSeconds, true);
            setDuration(event.target.getDuration());
            setQualities(event.target.getAvailableQualityLevels());
            setIsReady(true);
          },
          onStateChange: (event) => {
            setIsPlaying(event.data === YT.PlayerState.PLAYING);
            // Report immediately on ENDED rather than waiting for the next
            // periodic tick (up to 15s away) — the most reliable completion
            // signal the IFrame API gives us.
            if (event.data === YT.PlayerState.ENDED) {
              const player = playerRef.current;
              if (player) {
                onProgressRef.current(
                  Math.floor(player.getDuration()),
                  Math.floor(player.getDuration()),
                );
              }
            }
          },
        },
      });
    });

    return () => {
      destroyed = true;
      playerRef.current?.destroy();
    };
    // youtubeId only — re-mounting the player for prop changes we don't expect
    // mid-session (watermark label, initial seek) would restart playback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [youtubeId]);

  // Poll playback position — the IFrame API has no timeupdate event.
  useEffect(() => {
    if (!isReady) return;
    pollIntervalRef.current = window.setInterval(() => {
      const player = playerRef.current;
      if (!player) return;
      setCurrentTime(player.getCurrentTime());
      setDuration(player.getDuration());
    }, 500);
    return () => {
      if (pollIntervalRef.current) window.clearInterval(pollIntervalRef.current);
    };
  }, [isReady]);

  // Periodically report progress to the backend rather than on every poll tick.
  useEffect(() => {
    if (!isReady) return;
    reportIntervalRef.current = window.setInterval(() => {
      const player = playerRef.current;
      if (!player) return;
      onProgressRef.current(Math.floor(player.getCurrentTime()), Math.floor(player.getDuration()));
    }, PROGRESS_REPORT_INTERVAL_MS);
    return () => {
      if (reportIntervalRef.current) window.clearInterval(reportIntervalRef.current);
    };
  }, [isReady]);

  // Drift the watermark around the frame every few seconds so it can't just be
  // cropped out of a screen recording.
  useEffect(() => {
    watermarkIntervalRef.current = window.setInterval(() => {
      setWatermarkPos({
        top: 5 + Math.random() * 80,
        left: 5 + Math.random() * 70,
      });
    }, 7000);
    return () => {
      if (watermarkIntervalRef.current) window.clearInterval(watermarkIntervalRef.current);
    };
  }, []);

  // Keep our button/icon in sync with fullscreen state changed by any means —
  // our own button, Escape, F11, or the browser's native exit control.
  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(isDocFullscreen());
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  function togglePlay() {
    const player = playerRef.current;
    if (!player) return;
    if (isPlaying) player.pauseVideo();
    else player.playVideo();
  }

  function handleSeek(e: React.ChangeEvent<HTMLInputElement>) {
    const value = Number(e.target.value);
    setCurrentTime(value);
    playerRef.current?.seekTo(value, true);
  }

  function handleRateChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const rate = Number(e.target.value);
    setPlaybackRate(rate);
    playerRef.current?.setPlaybackRate(rate);
  }

  function handleQualityChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const q = e.target.value;
    setQuality(q);
    playerRef.current?.setPlaybackQuality(q);
  }

  // The container (video + watermark + controls) is the fullscreen target,
  // not the bare iframe — that's what keeps the watermark and custom controls
  // on top and visible while fullscreen, instead of just the raw video.
  function toggleFullscreen() {
    const el = containerRef.current as FullscreenCapableElement | null;
    if (!el) return;

    if (!isDocFullscreen()) {
      if (el.requestFullscreen) el.requestFullscreen();
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    } else {
      const doc = document as FullscreenCapableDocument;
      if (document.exitFullscreen) document.exitFullscreen();
      else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
    }
  }

  return (
    <div
      ref={containerRef}
      className={
        isFullscreen
          ? 'flex h-full w-full select-none flex-col overflow-hidden bg-black'
          : 'w-full select-none overflow-hidden rounded-xl bg-black'
      }
    >
      <div
        className={isFullscreen ? 'relative w-full flex-1' : 'relative aspect-video w-full'}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div ref={mountRef} className="pointer-events-none absolute inset-0" />

        {/* Sits above the iframe and eats every click/right-click so the real
            YouTube UI (context menu, "Watch on YouTube", double-click fullscreen)
            never receives direct interaction — only our controls below do. */}
        <button
          type="button"
          aria-label={isPlaying ? 'Pause' : 'Play'}
          onClick={togglePlay}
          className="absolute inset-0 z-10 cursor-pointer bg-transparent"
        />

        <div
          className="pointer-events-none absolute select-none text-sm font-medium text-white/30 transition-all duration-[3000ms] ease-in-out"
          style={{ top: `${watermarkPos.top}%`, left: `${watermarkPos.left}%` }}
        >
          {watermarkLabel}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 bg-slate-900 px-4 py-3 text-white">
        <button
          type="button"
          onClick={togglePlay}
          className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-semibold hover:bg-brand-700"
        >
          {isPlaying ? 'Pause' : 'Play'}
        </button>

        <span className="text-xs tabular-nums text-slate-300">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>

        <input
          type="range"
          min={0}
          max={duration || 0}
          step={1}
          value={currentTime}
          onChange={handleSeek}
          className="h-1 min-w-[120px] flex-1 accent-brand-500"
        />

        <select
          value={playbackRate}
          onChange={handleRateChange}
          className="rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-xs"
        >
          {PLAYBACK_RATES.map((rate) => (
            <option key={rate} value={rate}>
              {rate}x
            </option>
          ))}
        </select>

        {qualities.length > 0 && (
          <select
            value={quality}
            onChange={handleQualityChange}
            className="rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-xs"
          >
            <option value="default">Auto</option>
            {qualities.map((q) => (
              <option key={q} value={q}>
                {q}
              </option>
            ))}
          </select>
        )}

        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Fill screen'}
          className="rounded-md border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          {isFullscreen ? <CompressIcon /> : <ExpandIcon />}
        </button>
      </div>
    </div>
  );
}
