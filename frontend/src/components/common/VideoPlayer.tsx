import { useEffect, useRef, useState } from "react";
import ReactPlayer from "react-player";

interface Props {
  url: string;
  provider?: string;
  startAt?: number;
  onProgress?: (sec: number) => void;
  onComplete?: () => void;
  watermark?: string;
}

export default function VideoPlayer({
  url,
  provider,
  startAt = 0,
  onProgress,
  onComplete,
  watermark,
}: Props) {
  const playerRef = useRef<ReactPlayer>(null);
  const [ready, setReady] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => {
    completedRef.current = false;
  }, [url]);

  const handleReady = () => {
    setReady(true);
    if (startAt > 0 && playerRef.current) {
      playerRef.current.seekTo(startAt, "seconds");
    }
  };

  const handleProgress = (state: { playedSeconds: number; played: number }) => {
    onProgress?.(Math.floor(state.playedSeconds));
    if (!completedRef.current && state.played >= 0.95) {
      completedRef.current = true;
      onComplete?.();
    }
  };

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-3xl border border-gold-400/15 bg-ink-950 shadow-lift">
      <ReactPlayer
        ref={playerRef}
        url={url}
        controls
        playing={false}
        width="100%"
        height="100%"
        onReady={handleReady}
        onProgress={handleProgress}
        progressInterval={5000}
        config={{
          youtube: { playerVars: { modestbranding: 1, rel: 0 } },
          file: { attributes: { controlsList: "nodownload", disablePictureInPicture: true } },
        }}
      />
      {!ready && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-scrim/80 backdrop-blur-sm">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-gold-400/20 border-t-gold-400"></div>
        </div>
      )}
      {watermark && provider !== "youtube" && provider !== "vimeo" && (
        <div className="pointer-events-none absolute bottom-4 right-4 select-none font-mono text-xs text-cream/40">
          {watermark}
        </div>
      )}
    </div>
  );
}
