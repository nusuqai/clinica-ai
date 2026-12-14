"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

// The assistant bubble brings the chat, voice and realtime code with it. A
// clinic website loads it once the page has settled, so it never competes
// with the content for the first seconds of a visit.

const ChatBubble = dynamic(() => import("@/components/chat/chat-bubble"), { ssr: false });

export function LazyChat({ guest }: { guest: boolean }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(() => setReady(true), { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(() => setReady(true), 2000);
    return () => window.clearTimeout(id);
  }, []);
  return ready ? <ChatBubble guest={guest} /> : null;
}
