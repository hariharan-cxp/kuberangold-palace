"use client";

import { useEffect, useRef, useState } from "react";

const homepage = "/storefront-reference/home-sections.html?v=12";

export function TemplateHome() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const [height, setHeight] = useState<number>();

  useEffect(() => {
    function resize(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      const nextHeight = event.data?.palaceHomeHeight;
      if (Number.isFinite(nextHeight) && nextHeight > 0) {
        setHeight(Math.ceil(nextHeight));
      }
    }

    window.addEventListener("message", resize);
    setReady(true);
    return () => window.removeEventListener("message", resize);
  }, []);

  return (
    <iframe
      ref={frame}
      className="template-home"
      title="Palace campaigns and collections"
      src={ready ? homepage : undefined}
      style={height === undefined ? undefined : { height }}
    />
  );
}
