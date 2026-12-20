"use client";

import { Send } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { t } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { useSite } from "../site-root";
import type { ChatConfig } from "./bubble";

export interface TalkLine {
  id: string;
  mine: boolean;
  body: ReactNode;
}

/** The messages and the box to write in. */
export function Talk({
  config: c,
  lines,
  busy = false,
  onSay,
  voice,
}: {
  config: ChatConfig;
  lines: TalkLine[];
  busy?: boolean;
  onSay: (text: string) => void;
  /** Takes the place of the send button while nothing is written. */
  voice?: ReactNode;
}) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const [text, setText] = useState("");
  const box = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    box.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    end.current?.parentElement?.scrollTo({ top: end.current.offsetTop });
  }, [lines]);

  const say = (words: string) => {
    if (!words.trim() || busy) return;
    // The question just pressed goes away; typing goes on from the box.
    box.current?.focus({ preventScroll: true });
    onSay(words);
    setText("");
  };

  return (
    <>
      <div className="relative flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        <Line mine={false} radius={c.radius}>
          {t(c.greeting, locale)}
        </Line>
        {!lines.length && c.questions.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {c.questions.map((q, i) => (
              <button
                key={i}
                type="button"
                onClick={() => say(t(q.text, locale))}
                className="min-h-11 border border-border px-4 text-start text-heading hover:bg-secondary"
                style={{ borderRadius: c.radius }}
              >
                {t(q.text, locale)}
              </button>
            ))}
          </div>
        )}
        {lines.map((line) => (
          <Line key={line.id} mine={line.mine} radius={c.radius}>
            {line.body}
          </Line>
        ))}
        <div ref={end} />
      </div>
      <form
        className="flex gap-2 border-t border-border p-3"
        onSubmit={(e) => {
          e.preventDefault();
          say(text);
        }}
      >
        <input
          ref={box}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label={ar ? "رسالتك" : "Your message"}
          placeholder={ar ? "اكتب رسالتك" : "Write a message"}
          className="h-11 min-w-0 flex-1 border border-border bg-surface px-4 text-text outline-none focus-visible:ring-2 focus-visible:ring-ring"
          style={{ borderRadius: c.radius }}
        />
        {voice && !text.trim() ? (
          voice
        ) : (
          <button
            type="submit"
            disabled={busy}
            aria-label={ar ? "إرسال" : "Send"}
            className="flex size-11 shrink-0 items-center justify-center bg-primary text-primary-foreground hover:brightness-110 disabled:opacity-45"
            style={{ borderRadius: c.radius }}
          >
            <Send aria-hidden className="size-5 rtl:-scale-x-100" />
          </button>
        )}
      </form>
    </>
  );
}

function Line({ mine, radius, children }: { mine: boolean; radius: number; children: ReactNode }) {
  return (
    <div
      className={cn(
        "w-fit max-w-[85%] space-y-2 px-4 py-2.5 [overflow-wrap:anywhere]",
        mine ? "ms-auto bg-primary text-primary-foreground" : "bg-secondary text-heading"
      )}
      style={{
        borderRadius: radius,
        [mine ? "borderEndEndRadius" : "borderEndStartRadius"]: 4,
      }}
    >
      {children}
    </div>
  );
}

/** In the studio nobody answers; it only shows how a conversation looks. */
export function SampleTalk({ config }: { config: ChatConfig }) {
  const { locale } = useSite();
  const [said, setSaid] = useState<string[]>([]);
  const answer =
    locale === "ar"
      ? "هذه معاينة للشكل. في الموقع الحقيقي يرد هنا مساعد العيادة."
      : "This is a preview. On the real website the clinic's assistant answers here.";
  return (
    <Talk
      config={config}
      onSay={(text) => setSaid((all) => [...all, text])}
      lines={said.flatMap((text, i) => [
        { id: `${i}`, mine: true, body: text },
        { id: `${i}-answer`, mine: false, body: answer },
      ])}
    />
  );
}
