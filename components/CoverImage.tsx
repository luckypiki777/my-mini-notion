"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ds/Button";

interface CoverImageProps {
  /** Signal that triggers a refetch when it changes (e.g. `${page.id}:${page.updatedAt}`). */
  refreshKey: string;
  /** Image source base URL. Injectable for tests. */
  endpoint?: string;
  /** Milliseconds before a stalled load is treated as a failure. */
  timeoutMs?: number;
}

const DEFAULT_ENDPOINT =
  process.env.NEXT_PUBLIC_COVER_IMAGE_ENDPOINT ?? "https://cataas.com/cat/cute";

/**
 * Decorative cover banner shown above the document title.
 *
 * Fetches a cat photo via a plain <img> (browser handles loading; onLoad/onError
 * drive state). The image re-requests whenever `refreshKey` changes (edit / doc
 * switch), giving a fresh cat during the session. A monotonically increasing
 * `nonce` cache-busts the URL so each request is a new image. Height is fixed to
 * `--cover-h`, so the loading (skeleton), loaded, and error (retry) states never
 * shift the layout below. On failure — or if nothing arrives within `timeoutMs`
 * — a neutral state with a "다시 시도" button lets the user re-request.
 */
export function CoverImage({
  refreshKey,
  endpoint = DEFAULT_ENDPOINT,
  timeoutMs = 5000,
}: CoverImageProps) {
  const [prevKey, setPrevKey] = useState(refreshKey);
  const [nonce, setNonce] = useState(0);
  const [status, setStatus] = useState<"loading" | "loaded" | "error">(
    "loading",
  );

  // Adjust state during render when the refresh signal changes — React's
  // recommended prop-driven reset. Loop-free: onLoad changes only `status`,
  // never `refreshKey`, so a completed load never triggers another request.
  if (prevKey !== refreshKey) {
    setPrevKey(refreshKey);
    setNonce((n) => n + 1);
    setStatus("loading");
  }

  // Safety net: if neither load nor error fires within `timeoutMs` (e.g. a
  // silently stalled connection), fall back to the error state so the skeleton
  // never hangs forever (FR-007). Cleared on load/error/refetch/unmount.
  useEffect(() => {
    if (status !== "loading") return;
    const timer = setTimeout(() => setStatus("error"), timeoutMs);
    return () => clearTimeout(timer);
  }, [nonce, status, timeoutMs]);

  const retry = () => {
    setNonce((n) => n + 1);
    setStatus("loading");
  };

  return (
    <div
      className="mn-cover"
      data-status={status}
      style={{
        position: "relative",
        width: "100%",
        height: "var(--cover-h)",
        overflow: "hidden",
        background: "var(--surface-hover)",
      }}
    >
      {status !== "error" && (
        // eslint-disable-next-line @next/next/no-img-element -- 외부 API(cataas) 이미지를 next/image 최적화 없이 그대로 쓰는 것이 002 스펙의 의도다
        <img
          alt=""
          src={`${endpoint}?n=${nonce}`}
          onLoad={() => setStatus("loaded")}
          onError={() => setStatus("error")}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
            opacity: status === "loaded" ? 1 : 0,
            transition: "opacity var(--dur-med) var(--ease-standard)",
          }}
        />
      )}
      {status === "loading" && (
        <div className="mn-skeleton" style={{ position: "absolute", inset: 0 }} />
      )}
      {status === "error" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Button variant="secondary" size="sm" onClick={retry}>
            다시 시도
          </Button>
        </div>
      )}
    </div>
  );
}
