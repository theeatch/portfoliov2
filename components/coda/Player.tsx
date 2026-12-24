"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  FaArrowLeft,
  FaArrowUpRightFromSquare,
  FaBackwardStep,
  FaForwardStep,
  FaPause,
  FaPlay,
  FaVolumeHigh,
  FaVolumeXmark,
} from "react-icons/fa6";

import { recordings, type Recording } from "@/data/recordings";
import { cn } from "@/lib/utils";

/**
 * The coda: what comes after "fine". An audio-only room for my own recordings,
 * always in the black theme (it sets its own `.dark` scope, so the site's
 * light/dark choice never reaches it).
 *
 * Left: the plate of the piece that is up (its cover, title, transport), with
 * the timeline drawn as a keyboard: keys already played sit grey, the key
 * under the playhead is held down, and a press anywhere on it seeks there.
 * Right: the programme, one row per recording, pressed (inverted) while it plays.
 */

const fmt = (s: number | undefined) =>
  s === undefined || !Number.isFinite(s) || s < 0
    ? "-:--"
    : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const label = (r: Recording) =>
  r.kind === "cover" ? (r.by ? `Cover · ${r.by}` : "Cover") : "Original";

const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number];

const Player = () => {
  const reduced = useReducedMotion();
  const rise = (i: number, y = 20) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.8, delay: 0.1 + i * 0.07, ease: EASE },
        };

  const audioRef = useRef<HTMLAudioElement>(null);
  const wantPlay = useRef(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.9);
  const [muted, setMuted] = useState(false);
  const [lengths, setLengths] = useState<Record<string, number>>({});

  const track = recordings[index] as Recording | undefined;
  const length = duration || (track ? lengths[track.id] ?? 0 : 0);
  const count = recordings.length;

  // read every file's length up front (metadata only: a few KB each)
  useEffect(() => {
    const probes = recordings.map((r) => {
      const a = new Audio();
      a.preload = "metadata";
      a.onloadedmetadata = () => setLengths((l) => ({ ...l, [r.id]: a.duration }));
      a.src = r.src;
      return a;
    });
    return () =>
      probes.forEach((a) => {
        a.onloadedmetadata = null;
        a.removeAttribute("src");
        a.load();
      });
  }, []);

  // a new track: start it if the visitor asked for sound
  useEffect(() => {
    const a = audioRef.current;
    if (!a || !track) return;
    setTime(0);
    setDuration(lengths[track.id] ?? 0);
    if (wantPlay.current) a.play().catch(() => setPlaying(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    a.volume = volume;
    a.muted = muted;
  }, [volume, muted]);

  const toggle = useCallback(() => {
    const a = audioRef.current;
    if (!a || !track) return;
    if (a.paused) {
      wantPlay.current = true;
      a.play().catch(() => setPlaying(false));
    } else {
      wantPlay.current = false;
      a.pause();
    }
  }, [track]);

  const choose = useCallback(
    (i: number) => {
      if (i === index) return toggle();
      wantPlay.current = true;
      setIndex(i);
    },
    [index, toggle]
  );

  const step = useCallback(
    (dir: 1 | -1) => {
      if (!count) return;
      const a = audioRef.current;
      // "previous" restarts the piece first, like any player
      if (dir === -1 && a && a.currentTime > 3) {
        a.currentTime = 0;
        return;
      }
      setIndex((i) => (i + dir + count) % count);
    },
    [count]
  );

  const seekTo = useCallback((t: number) => {
    const a = audioRef.current;
    if (!a || !Number.isFinite(a.duration)) return;
    a.currentTime = Math.max(0, Math.min(a.duration, t));
    setTime(a.currentTime);
  }, []);

  // space plays / pauses, arrows step through the piece
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, [contenteditable]")) return;
      if (e.code === "Space" && !el.closest("button, a, [role=slider]")) {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);

  // the lock screen / headphone buttons
  useEffect(() => {
    if (!track || !("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: "Dhruv Negi",
      album: label(track),
      artwork: track.cover ? [{ src: track.cover, sizes: "512x512" }] : [],
    });
    const ms = navigator.mediaSession;
    ms.setActionHandler("play", toggle);
    ms.setActionHandler("pause", toggle);
    ms.setActionHandler("previoustrack", () => step(-1));
    ms.setActionHandler("nexttrack", () => step(1));
    return () => {
      (["play", "pause", "previoustrack", "nexttrack"] as const).forEach((a) =>
        ms.setActionHandler(a, null)
      );
    };
  }, [track, toggle, step]);

  /* the transport: on phones and tablets it is a bar pinned to the foot of the
     screen (with the piece's name, since the plate scrolls away); from lg up it
     sits under the cover, inside the one-screen layout */
  const transport = (docked: boolean) =>
    track && (
    <div
      className={cn(
        docked
          ? "fixed inset-x-0 bottom-0 z-30 border-t border-ink/25 bg-black/95 px-4 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md sm:px-8 lg:hidden"
          : "hidden lg:block"
      )}
    >
      <div className="mx-auto max-w-3xl lg:max-w-none">
        {/* what is up, for the pinned bar only */}
        <div className="mb-2.5 flex items-center gap-3 lg:hidden">
          {track.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={track.cover} alt="" className="h-9 w-9 shrink-0 border border-ink/30 object-cover" />
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-ink/30">
              <CodaSign className="h-4 w-4 opacity-50" />
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate font-display text-[14px] leading-tight tracking-[0.06em]">{track.title}</span>
            <span className="block truncate text-xs italic text-ink/60">{label(track)}</span>
          </span>
          <span className="shrink-0 font-display text-[11px] tracking-[0.1em] text-ink/60">
            {fmt(time)} / {fmt(length || undefined)}
          </span>
        </div>

        <Timeline time={time} duration={length} onSeek={seekTo} className="h-9 sm:h-11 lg:h-14" />

        <div className="mt-2 hidden items-center justify-between font-display text-[12px] tracking-[0.12em] text-ink/60 lg:flex">
          <span>{fmt(time)}</span>
          <span>{fmt(length || undefined)}</span>
        </div>

        <div className="mt-3 flex items-center gap-2.5 sm:gap-3 lg:mt-4">
          <TransportKey label="Previous" onClick={() => step(-1)}>
            <FaBackwardStep className="h-3.5 w-3.5" />
          </TransportKey>
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause" : "Play"}
            className="inline-flex h-11 flex-1 items-center justify-center gap-3 border border-b-[4px] border-ink bg-[rgb(var(--key-white))] font-display text-[12px] tracking-[0.12em] text-[rgb(var(--key-black))] transition-[transform,background-color,border-width] duration-150 hover:bg-[rgb(var(--key-white-hover))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink active:translate-y-[3px] active:border-b sm:text-[13px] lg:h-12"
          >
            {playing ? <FaPause className="h-3.5 w-3.5" /> : <FaPlay className="h-3.5 w-3.5" />}
            {playing ? "PAUSE" : "PLAY"}
          </button>
          <TransportKey label="Next" onClick={() => step(1)}>
            <FaForwardStep className="h-3.5 w-3.5" />
          </TransportKey>

          {/* phones and tablets have their own volume keys (and iOS ignores this one) */}
          <div className="ml-3 hidden items-center gap-3 xl:flex">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? "Unmute" : "Mute"}
              className="text-ink/70 transition-colors hover:text-ink focus-visible:text-ink focus-visible:outline-none"
            >
              {muted || volume === 0 ? <FaVolumeXmark className="h-4 w-4" /> : <FaVolumeHigh className="h-4 w-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={muted ? 0 : volume}
              onChange={(e) => {
                setVolume(Number(e.target.value));
                setMuted(false);
              }}
              aria-label="Volume"
              className="coda-range w-24"
              style={{ "--v": `${(muted ? 0 : volume) * 100}%` } as React.CSSProperties}
            />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    // below lg the page scrolls; from lg up it is exactly one screen, and only the programme scrolls
    <div className="coda-root dark fixed inset-0 overflow-y-auto bg-black text-ink [color-scheme:dark] lg:overflow-hidden">
      {track && (
        <audio
          ref={audioRef}
          src={track.src}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onEnded={() => {
            // play through the programme, stopping after the last piece
            if (index < count - 1) {
              wantPlay.current = true;
              setIndex(index + 1);
            } else wantPlay.current = false;
          }}
        />
      )}

      {transport(true)}

      <div
        className={cn(
          "mx-auto flex min-h-full w-full max-w-7xl flex-col px-4 pt-5 sm:px-8 sm:pt-7 lg:h-full lg:px-10 lg:pb-6 lg:pt-6",
          // room for the pinned transport bar
          track ? "pb-48 sm:pb-52" : "pb-10"
        )}
      >
        <motion.nav {...rise(0, -10)} className="flex shrink-0 items-center justify-between">
          <a
            href="/#contact"
            className="group inline-flex items-center gap-2.5 py-2 font-display text-[11px] tracking-[0.14em] text-ink/70 transition-colors hover:text-ink focus-visible:text-ink focus-visible:outline-none sm:text-[12px]"
          >
            <FaArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-0.5" />
            BACK TO FINE
          </a>
          <CodaSign className="h-6 w-6 text-ink/60 sm:h-7 sm:w-7" />
        </motion.nav>

        {/* the head of the page, set like SectionHeading */}
        <header className="relative mt-6 max-w-3xl shrink-0 pl-6 sm:mt-10 sm:pl-9 lg:mt-6">
          <span aria-hidden className="absolute inset-y-0 left-0 w-[5px] bg-ink sm:w-[6px]" />
          <span aria-hidden className="absolute inset-y-0 left-[10px] w-px bg-ink sm:left-[12px]" />
          <motion.p {...rise(1)} className="eyebrow text-[0.95rem] sm:text-[1.05rem]">
            Coda · after the end
          </motion.p>
          <motion.h1 {...rise(2)} className="heading mt-1 lg:text-[2.3rem]">
            Things I&apos;ve <em className="text-ink/75">recorded</em>
          </motion.h1>
          <motion.p {...rise(3)} className="coda-short-hide mt-2 max-w-xl text-sm leading-relaxed text-white-100 md:text-base">
            Covers and a few originals, played and recorded by me. Headphones help.
          </motion.p>
        </header>

        {!track ? (
          <motion.div {...rise(4)} className="mt-12 border-y border-ink/35 py-16 text-center">
            <CodaSign className="mx-auto h-12 w-12 text-ink/40" />
            <p className="mt-6 font-display text-lg tracking-[0.08em]">Tacet</p>
            <p className="mt-1 text-sm italic text-ink/60">Nothing to play yet. The tape is still rolling.</p>
          </motion.div>
        ) : (
          <div className="mt-8 flex flex-col gap-10 sm:mt-10 lg:mt-7 lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14 xl:gap-20">
            {/* ---------- the plate: what is playing ---------- */}
            <motion.section {...rise(4)} aria-label="Now playing" className="lg:flex lg:min-h-0 lg:flex-col lg:[container-type:size]">
              {/* phones: cover over title; tablets: side by side; lg: the cover takes whatever height is left */}
              <div className="flex flex-col gap-5 sm:grid sm:grid-cols-[13rem_minmax(0,1fr)] sm:items-end sm:gap-7 md:grid-cols-[15rem_minmax(0,1fr)] lg:contents">
                <div className="lg:shrink-0">
                  <div className="relative mx-auto aspect-square w-full max-w-[17rem] border border-ink/40 bg-page sm:mx-0 sm:max-w-none lg:w-[min(100cqw,calc(100cqh-var(--coda-reserve)))]">
                    {track.cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={track.id}
                        src={track.cover}
                        alt=""
                        className={cn(
                          "h-full w-full object-cover transition-[filter] duration-700",
                          !playing && "grayscale"
                        )}
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-5 p-6 text-center">
                        <CodaSign className="h-12 w-12 text-ink/35" />
                        <span className="font-display text-lg tracking-[0.08em] sm:text-xl">{track.title}</span>
                      </div>
                    )}
                    <span className="absolute left-0 top-0 bg-black px-2.5 py-1 font-display text-[10px] tracking-[0.16em] text-ink/80 sm:px-3 sm:py-1.5 sm:text-[11px]">
                      {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
                    </span>
                    {track.cover && track.coverSource && (
                      <a
                        href={track.coverSource}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Source of the cover image for ${track.title}`}
                        className="absolute bottom-0 right-0 inline-flex items-center gap-1.5 bg-black px-2.5 py-1 font-display text-[10px] tracking-[0.16em] text-ink/70 transition-colors hover:bg-ink hover:text-page focus-visible:bg-ink focus-visible:text-page focus-visible:outline-none sm:px-3 sm:py-1.5 sm:text-[11px]"
                      >
                        IMAGE
                        <FaArrowUpRightFromSquare className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="shrink-0 text-center sm:text-left lg:mt-5">
                  <p className="eyebrow text-[0.95rem]">
                    {label(track)}
                    {track.year ? ` · ${track.year}` : ""}
                  </p>
                  <h2 className="mt-1 font-display text-2xl leading-tight tracking-[0.05em] sm:text-3xl lg:text-[1.75rem]">
                    {track.title}
                  </h2>
                  {track.note && (
                    <p className="coda-short-hide mt-2 text-sm italic leading-relaxed text-ink/65">{track.note}</p>
                  )}
                </div>
              </div>

              <div className="shrink-0 lg:mt-auto lg:pt-5">{transport(false)}</div>
            </motion.section>

            {/* ---------- the programme ---------- */}
            <section aria-label="Recordings" className="lg:flex lg:min-h-0 lg:flex-col">
              <motion.p {...rise(5)} className="mb-3 shrink-0 font-display text-[11px] tracking-[0.16em] text-ink/60 sm:mb-4 sm:text-[12px]">
                PROGRAMME · {count} {count === 1 ? "PIECE" : "PIECES"}
              </motion.p>
              <div className="coda-scroll lg:min-h-0 lg:overflow-y-auto">
                <ol className="relative">
                  <span aria-hidden className="absolute inset-y-0 left-0 z-10 w-[3px] bg-ink" />
                  <span aria-hidden className="absolute inset-y-0 right-[7px] z-10 w-px bg-ink" />
                  <span aria-hidden className="absolute inset-y-0 right-0 z-10 w-[4px] bg-ink" />
                  {recordings.map((r, i) => {
                    const active = i === index;
                    return (
                      <motion.li key={r.id} {...rise(6 + i, 16)} className="border-t border-ink/35 last:border-b">
                        <button
                          type="button"
                          onClick={() => choose(i)}
                          aria-current={active ? "true" : undefined}
                          aria-label={`${active && playing ? "Pause" : "Play"} ${r.title}`}
                          className={cn(
                            "group flex w-full items-center gap-3 py-3.5 pl-5 pr-7 text-left transition-colors focus-visible:outline-none sm:gap-5 sm:py-4 sm:pl-7 sm:pr-9",
                            active
                              ? "bg-ink text-page"
                              : "text-ink hover:bg-ink/[0.08] focus-visible:bg-ink/[0.08]"
                          )}
                        >
                          <span className="flex w-5 shrink-0 justify-center font-display text-[12px] tracking-[0.08em] sm:w-6 sm:text-[13px]">
                            {active && playing ? (
                              <Bars />
                            ) : (
                              <>
                                <span className={cn("[@media(hover:hover)]:group-hover:hidden", active ? "text-page/80" : "text-ink/55")}>
                                  {String(i + 1).padStart(2, "0")}
                                </span>
                                <FaPlay className="hidden h-3 w-3 [@media(hover:hover)]:group-hover:block" />
                              </>
                            )}
                          </span>

                          {r.cover ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={r.cover}
                              alt=""
                              loading="lazy"
                              className={cn(
                                "h-10 w-10 shrink-0 border object-cover sm:h-11 sm:w-11",
                                active ? "border-page/40" : "border-ink/30 grayscale"
                              )}
                            />
                          ) : (
                            <span
                              className={cn(
                                "flex h-10 w-10 shrink-0 items-center justify-center border sm:h-11 sm:w-11",
                                active ? "border-page/40" : "border-ink/30"
                              )}
                            >
                              <CodaSign className="h-5 w-5 opacity-50" />
                            </span>
                          )}

                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-display text-[15px] leading-tight tracking-[0.05em] sm:text-[17px]">
                              {r.title}
                            </span>
                            <span
                              className={cn(
                                "block truncate text-[13px] italic sm:text-sm",
                                active ? "text-page/75" : "text-ink/65"
                              )}
                            >
                              {label(r)}
                              {r.year ? ` · ${r.year}` : ""}
                            </span>
                          </span>

                          <span
                            className={cn(
                              "shrink-0 font-display text-[11px] tracking-[0.1em] sm:text-[12px]",
                              active ? "text-page/80" : "text-ink/55"
                            )}
                          >
                            {fmt(lengths[r.id])}
                          </span>
                        </button>
                      </motion.li>
                    );
                  })}
                </ol>
              </div>
              <p className="mt-10 shrink-0 text-center text-sm text-white-100 lg:mt-auto lg:pt-6 lg:text-right">
                © {new Date().getFullYear()} Dhruv Negi - <em className="italic">al coda</em>
              </p>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */

/** Prev / next: an ebony key beside the ivory play key. */
const TransportKey = ({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className="inline-flex h-11 w-12 shrink-0 items-center justify-center border border-b-[4px] border-ink/50 lg:h-12 lg:w-14 bg-[rgb(var(--key-black))] text-[rgb(var(--key-white))] transition-[transform,background-color,border-width] duration-150 hover:bg-[rgb(var(--key-black-down))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink active:translate-y-[3px] active:border-b"
  >
    {children}
  </button>
);

/* 3 octaves C to C: 22 white keys, sharps after C D F G A of each octave */
const WHITES = 22;
const HAS_SHARP = (i: number) => i < WHITES - 1 && [0, 1, 3, 4, 5].includes(i % 7);

/**
 * The timeline as a keyboard. Keys behind the playhead are played (grey), the
 * key under it is held down. Press or drag anywhere to seek; as a slider it
 * also takes the arrow keys (5 s), Home and End.
 */
const Timeline = ({
  time,
  duration,
  onSeek,
  className,
}: {
  time: number;
  duration: number;
  onSeek: (t: number) => void;
  className?: string;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const p = duration > 0 ? Math.min(1, time / duration) : 0;
  const current = duration > 0 ? Math.min(WHITES - 1, Math.floor(p * WHITES)) : -1;

  const seekFromX = (x: number) => {
    const el = ref.current;
    if (!el || !duration) return;
    const r = el.getBoundingClientRect();
    onSeek(((x - r.left) / r.width) * duration);
  };

  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration) || 0}
      aria-valuenow={Math.round(time)}
      aria-valuetext={`${fmt(time)} of ${fmt(duration || undefined)}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        seekFromX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) seekFromX(e.clientX);
      }}
      onKeyDown={(e) => {
        const by: Record<string, number> = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 };
        if (e.key in by) onSeek(time + by[e.key]);
        else if (e.key === "Home") onSeek(0);
        else if (e.key === "End") onSeek(duration - 0.5);
        else return;
        e.preventDefault();
      }}
      className={cn(
        "relative flex cursor-pointer touch-none select-none border border-ink/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink",
        className
      )}
    >
      {Array.from({ length: WHITES }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-full flex-1 border-r border-[rgb(var(--key-line))] last:border-r-0 transition-[background-color,transform] duration-200",
            i === current
              ? "translate-y-[3px] bg-[rgb(var(--key-white-down))]"
              : i < current
                ? "bg-[rgb(var(--key-white)/0.62)]"
                : "bg-[rgb(var(--key-white))]"
          )}
        />
      ))}
      {/* the sharps: drawn over the seams, they never take the pointer */}
      {Array.from({ length: WHITES }, (_, i) =>
        HAS_SHARP(i) ? (
          <span
            key={`s${i}`}
            aria-hidden
            className="pointer-events-none absolute top-0 h-[58%] border border-t-0 border-[rgb(var(--key-edge)/0.4)] bg-[rgb(var(--key-black))]"
            style={{ left: `${((i + 1) / WHITES) * 100}%`, width: `${(0.6 / WHITES) * 100}%`, transform: "translateX(-50%)" }}
          />
        ) : null
      )}
    </div>
  );
};

/** three bars rising and falling: the row that is sounding */
const Bars = () => (
  <span aria-hidden className="coda-bars flex h-3.5 items-end gap-[3px]">
    <span />
    <span />
    <span />
  </span>
);

/** The coda sign: a circle crossed through. */
const CodaSign = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 40 40" aria-hidden className={className} fill="none" stroke="currentColor">
    <ellipse cx="20" cy="20" rx="9" ry="12" strokeWidth="3.2" />
    <path d="M20 2v36M4 20h32" strokeWidth="1.8" />
  </svg>
);

export default Player;
