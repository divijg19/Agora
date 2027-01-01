import { motion } from "framer-motion";
import { memo, useLayoutEffect, useRef } from "react";

import { ArgumentText } from "./ArgumentText";

interface DialogueBoxProps {
  color: string;
  punchlineStart?: number;
  speakerName: string | null;
  rawText: string;
  following: boolean;
  onFollow: (value: boolean) => void;
  speakerSide: "left" | "right";
}

const DialogueTail = memo(function DialogueTail({
  speakerSide,
}: {
  speakerSide: "left" | "right";
}) {
  const clipId = `dialogue-tail-clip-${speakerSide}`;
  const bladeFill = "#171717";
  const bladeHighlight = "#f5f5f5";
  const sheenStops = [
    "rgba(255, 255, 255, 0)",
    "rgba(255, 255, 255, 0.65)",
    "rgba(255, 255, 255, 0)",
  ];

  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 48 36"
      className={`pointer-events-none absolute top-3 h-10 w-12 drop-shadow-[0_0_14px_rgba(0,0,0,0.6)] ${
        speakerSide === "left"
          ? "left-0 translate-x-[-92%]"
          : "right-0 translate-x-[92%]"
      } ${speakerSide === "right" ? "scale-x-[-1]" : ""}`}
      initial={{ opacity: 1, scale: 1 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <defs>
        <clipPath id={clipId}>
          <polygon points="42,8 42,28 14,28 4,18 14,8" />
        </clipPath>
        <linearGradient
          id={`${clipId}-sheen`}
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor={sheenStops[0]} />
          <stop offset="35%" stopColor={sheenStops[0]} />
          <stop offset="50%" stopColor={sheenStops[1]} />
          <stop offset="65%" stopColor={sheenStops[0]} />
          <stop offset="100%" stopColor={sheenStops[2]} />
        </linearGradient>
      </defs>
      <polygon points="42,8 42,28 14,28 4,18 14,8" fill={bladeFill} />
      <g clipPath={`url(#${clipId})`}>
        <motion.rect
          x="-12"
          y="6"
          width="14"
          height="24"
          fill={`url(#${clipId}-sheen)`}
          animate={{ x: [-12, 26, 48] }}
          transition={{
            duration: 2.8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      </g>
      <path
        d="M25 18L34 11L40 18L34 25Z"
        fill={bladeHighlight}
        opacity="0.26"
      />
      <path
        d="M13 18H40"
        stroke={bladeHighlight}
        strokeLinecap="round"
        strokeWidth="1.8"
        opacity="0.95"
      />
    </motion.svg>
  );
});

function followLatest(node: HTMLElement) {
  const bottom = node.scrollHeight - node.clientHeight;
  if (bottom - node.scrollTop > 1) node.scrollTop = bottom;
}

export function DialogueBox({
  speakerName,
  rawText,
  following,
  onFollow,
  color,
  punchlineStart,
  speakerSide,
}: DialogueBoxProps) {
  const body = useRef<HTMLElement>(null);
  const position = useRef({ top: 0, width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    function layout(node: HTMLElement) {
      const previous = position.current;
      if (following) followLatest(node);
      else if (previous.width && node.clientWidth !== previous.width)
        node.scrollTop = (previous.top * previous.width) / node.clientWidth;
      position.current = {
        top: node.scrollTop,
        width: node.clientWidth,
        height: node.clientHeight,
      };
    }
    layout(el);
    const resize = new ResizeObserver(() => layout(el));
    resize.observe(el);
    return () => resize.disconnect();
  }, [following]);

  useLayoutEffect(() => {
    const el = body.current;
    if (!rawText || !el || !following) return;
    // A scroll gesture can precede its scroll event by a frame.
    if (
      el.scrollTop < position.current.top - 2 &&
      el.clientWidth === position.current.width &&
      el.clientHeight === position.current.height &&
      el.scrollTop + el.clientHeight < el.scrollHeight - 2
    ) {
      onFollow(false);
      return;
    }
    followLatest(el);
    position.current.top = el.scrollTop;
  }, [rawText, following, onFollow]);

  return (
    <>
      <div className="match-dialogue absolute z-30">
        <div
          className={`relative flex flex-col max-h-full border-2 md:border-4 px-3 md:px-6 py-2 bg-black/85 border-arena-border ${speakerSide === "left" ? "rounded-r-xl" : "rounded-l-xl"}`}
        >
          <DialogueTail speakerSide={speakerSide} />

          {/* Speaker Badge (UI Font - Monospace) */}
          <div className="speaker-label text-lg font-bold uppercase tracking-widest mb-2 font-mono text-gray-300">
            {speakerName ? `>> ${speakerName}` : ">> AWAITING NEURAL LINK..."}
          </div>

          {/* The Argument Text (Modern Font - Sans Serif, Reduced Size) */}
          <section
            ref={body}
            id="current-argument"
            onScroll={(event) => {
              const node = event.currentTarget;
              const previous = position.current;
              if (
                node.clientWidth !== previous.width ||
                node.clientHeight !== previous.height ||
                Math.abs(node.scrollTop - previous.top) < 1
              )
                return;
              previous.top = node.scrollTop;
              onFollow(
                node.scrollHeight - node.clientHeight - node.scrollTop <= 2,
              );
            }}
            aria-label="Argument"
            // biome-ignore lint/a11y/noNoninteractiveTabindex: Allow keyboard scrolling.
            tabIndex={0}
            className="dialogue-text overflow-y-auto text-base md:text-xl leading-relaxed font-sans font-normal tracking-wide text-gray-200"
          >
            <ArgumentText text={rawText} start={punchlineStart} color={color} />

            {/* Elegant Cursor */}
            <motion.span
              animate={{ opacity: [1, 0] }}
              transition={{ repeat: Infinity, duration: 0.8 }}
              className="inline-block w-2 h-6 ml-2 align-middle bg-white"
            />
          </section>
        </div>
      </div>
      {!following && (
        <button
          className="jump-latest"
          type="button"
          aria-controls="current-argument"
          onClick={() => {
            body.current?.focus({ preventScroll: true });
            onFollow(true);
          }}
        >
          Jump to latest
        </button>
      )}
    </>
  );
}
