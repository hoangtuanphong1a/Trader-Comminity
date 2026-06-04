import { describe, it, expect } from "vitest";
import { resolvePlayback } from "../videoService";

describe("videoService.resolvePlayback", () => {
  it("returns embed URL for YouTube provider", () => {
    const r = resolvePlayback({
      provider: "youtube",
      providerId: "dQw4w9WgXcQ",
      videoUrl: "https://youtu.be/dQw4w9WgXcQ",
    });
    expect(r.provider).toBe("youtube");
    expect(r.playbackUrl).toBe("https://www.youtube.com/embed/dQw4w9WgXcQ");
    expect(r.embeddable).toBe(true);
  });

  it("falls back to videoUrl when providerId is missing for YouTube", () => {
    const r = resolvePlayback({
      provider: "youtube",
      providerId: null,
      videoUrl: "https://example.com/raw.mp4",
    });
    expect(r.playbackUrl).toBe("https://example.com/raw.mp4");
  });

  it("extracts YouTube ID from videoUrl when providerId missing", () => {
    const r = resolvePlayback({
      provider: "youtube",
      providerId: null,
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    });
    expect(r.playbackUrl).toBe("https://www.youtube.com/embed/dQw4w9WgXcQ");
  });

  it("returns Vimeo embed URL", () => {
    const r = resolvePlayback({
      provider: "vimeo",
      providerId: "12345",
      videoUrl: "https://vimeo.com/12345",
    });
    expect(r.playbackUrl).toBe("https://player.vimeo.com/video/12345");
  });

  it("passes through url provider as-is", () => {
    const r = resolvePlayback({
      provider: "url",
      providerId: null,
      videoUrl: "https://example.com/video.m3u8",
    });
    expect(r.provider).toBe("url");
    expect(r.playbackUrl).toBe("https://example.com/video.m3u8");
  });

  it("handles cloudflare provider", () => {
    const r = resolvePlayback({
      provider: "cloudflare",
      providerId: "abc123",
      videoUrl: "https://customer.cloudflarestream.com/abc123/manifest.m3u8",
    });
    expect(r.provider).toBe("cloudflare");
    expect(r.embeddable).toBe(true);
  });
});
