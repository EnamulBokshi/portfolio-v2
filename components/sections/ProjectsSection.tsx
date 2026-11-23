"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { 
  Maximize2, 
  ExternalLink, 
  Code2, 
  ChevronLeft, 
  ChevronRight, 
  X, 
  Expand, 
  Shrink 
} from "lucide-react";
import type { Project } from "@prisma/client";

type ProjectImage = { url: string; alt?: string | null; id?: string; order?: number; projectId?: string };
type ProjectWithImages = Project & { images?: ProjectImage[] };

interface ProjectsSectionProps {
  projects: ProjectWithImages[];
}

const MEDIA_CYCLE_MS = 5000;

// Alt captions surfaced in the info card
const MEDIA_CAPTION_LABELS: Record<string, string> = {
  "dashboard":        "Admin Dashboard",
  "live-map":         "Live Map",
  "passenger-portal": "Passenger Portal",
  "drivers":          "Driver Registry",
  "architecture":     "System Architecture",
  "livedesk":         "Live Desk Command Center",
  "quickstart":       "Embed Quickstart & Docs",
  "docs":             "Integration Docs",
  "landing":          "Storefront Landing",
  "editor-timeline":  "Timeline & AI Co-Editor",
  "editor-captions":  "Skia Captions & Presets",
  "admin-console":    "GPU Fleet & Telemetry Console",
  "landing-hero":     "Landing & Timeline Player",
  "workspace":        "Workspace Projects",
};

function captionFromAlt(alt?: string | null): string {
  if (!alt) return "";
  const lower = (alt ?? "").toLowerCase();
  for (const [key, label] of Object.entries(MEDIA_CAPTION_LABELS)) {
    if (lower.includes(key)) return label;
  }
  return alt.split(" · ")[0] ?? alt;
}

export function ProjectsSection({ projects }: ProjectsSectionProps) {
  const [currentProject, setCurrentProject] = useState(0);
  const [currentMedia, setCurrentMedia]     = useState(0);
  const [mediaProgress, setMediaProgress]   = useState(0);   // 0–1
  const [fitMode, setFitMode]               = useState<"cover" | "contain">("contain");
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const rafRef      = useRef<number | null>(null);
  const startRef    = useRef<number | null>(null);
  const wheelLocked = useRef(false);

  const proj        = projects[currentProject];
  const mediaList   = proj?.images ?? [];
  const totalMedia  = mediaList.length;
  const hasMedia    = totalMedia > 0;

  // ── Reset media when project changes ──────────────────────────────────────
  useEffect(() => {
    setCurrentMedia(0);
    setMediaProgress(0);
  }, [currentProject]);

  // ── Auto-cycle media within a project (paused if lightbox is open) ─────────
  useEffect(() => {
    if (totalMedia <= 1 || isLightboxOpen) {
      setMediaProgress(0);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    startRef.current = null;
    setMediaProgress(0);

    const tick = (ts: number) => {
      if (!startRef.current) startRef.current = ts;
      const elapsed = ts - startRef.current;
      const p = Math.min(elapsed / MEDIA_CYCLE_MS, 1);
      setMediaProgress(p);
      if (p < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setCurrentMedia((m) => (m + 1) % totalMedia);
        startRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [currentMedia, totalMedia, isLightboxOpen]);

  // ── Navigate projects ──────────────────────────────────────────────────────
  const goTo = useCallback((idx: number) => {
    if (idx < 0 || idx >= projects.length) return;
    setCurrentProject(idx);
  }, [projects.length]);

  // ── Wheel handler (scoped to this section) ─────────────────────────────────
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = containerRef.current;
    if (!el || isLightboxOpen) return;
    const handler = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 20) return;
      e.preventDefault();
      e.stopPropagation();
      if (wheelLocked.current) return;
      wheelLocked.current = true;
      setTimeout(() => { wheelLocked.current = false; }, 800);
      if (e.deltaY > 0) goTo(currentProject + 1);
      else              goTo(currentProject - 1);
    };
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, [currentProject, goTo, isLightboxOpen]);

  if (!projects || projects.length === 0) {
    return (
      <div className="flex items-center justify-center h-full font-mono text-xs text-zinc-500">
        No projects available.
      </div>
    );
  }

  const currentImage = hasMedia ? mediaList[currentMedia] : null;
  const circumference = 2 * Math.PI * 10; // r=10

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 overflow-hidden rounded-2xl bg-[#07070a] select-none"
    >
      {/* ── Background media layer with contrast & visibility enhancements ── */}
      <AnimatePresence mode="wait">
        {currentImage ? (
          <motion.div
            key={`${currentProject}-${currentMedia}-${fitMode}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
            className="absolute inset-0 z-0 flex items-center justify-center overflow-hidden"
          >
            {/* Ambient atmospheric blurred glow behind the screenshot */}
            <div className="absolute inset-0 overflow-hidden opacity-30 filter blur-3xl scale-125 pointer-events-none">
              <Image
                src={currentImage.url}
                alt=""
                fill
                className="object-cover object-center"
                sizes="50vw"
                priority
              />
            </div>

            {/* Primary Sharp Screenshot Presentation — 100% uncropped in contain mode */}
            <div
              className={`relative w-full h-full flex items-center justify-center ${
                fitMode === "contain"
                  ? "pt-12 pb-32 sm:pb-36 px-4 sm:px-12"
                  : ""
              }`}
            >
              <div
                className={`relative w-full h-full ${
                  fitMode === "contain"
                    ? "max-w-4xl max-h-[64vh] rounded-xl overflow-hidden border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.85)] cursor-pointer group"
                    : ""
                }`}
                onClick={() => fitMode === "contain" && setIsLightboxOpen(true)}
                title={fitMode === "contain" ? "Click to inspect full resolution" : undefined}
              >
                <Image
                  src={currentImage.url}
                  alt={currentImage.alt ?? proj.title}
                  fill
                  className={`${
                    fitMode === "contain"
                      ? "object-contain"
                      : "object-cover object-center"
                  } contrast-[1.08] brightness-[1.04] transition-all duration-300`}
                  sizes="90vw"
                  priority={currentMedia === 0 && currentProject === 0}
                />
              </div>
            </div>
          </motion.div>
        ) : (
          <div
            key={`gradient-${currentProject}`}
            className="absolute inset-0 z-0"
            style={{
              background: `radial-gradient(ellipse at 50% 40%, #151520 0%, #060609 100%)`,
            }}
          />
        )}
      </AnimatePresence>

      {/* ── Targeted Vignette & Depth Shadow Overlays ──────────────────────── */}
      <div
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          background: fitMode === "cover" ? `
            linear-gradient(to top, rgba(3,3,5,0.95) 0%, rgba(3,3,5,0.75) 28%, rgba(3,3,5,0.3) 55%, transparent 100%),
            linear-gradient(to bottom, rgba(3,3,5,0.85) 0%, rgba(3,3,5,0.3) 18%, transparent 40%)
          ` : `
            linear-gradient(to top, rgba(3,3,5,0.88) 0%, rgba(3,3,5,0.45) 25%, transparent 50%),
            linear-gradient(to bottom, rgba(3,3,5,0.6) 0%, transparent 20%)
          `,
        }}
      />

      {/* ── Timeline progress bar (top) ──────────────────────────────────────── */}
      <div className="absolute top-0 left-0 right-0 z-30 h-[2px] bg-white/[0.08]">
        <motion.div
          className="h-full bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.8)]"
          animate={{ width: `${((currentProject) / Math.max(projects.length - 1, 1)) * 100}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </div>

      {/* ── Slide content ────────────────────────────────────────────────────── */}
      <div className="absolute inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 pointer-events-none">
        
        {/* ── Top row: timeline pill + media actions ─────────────────────────── */}
        <div className="flex items-center justify-between pointer-events-auto">
          {/* Timeline pill */}
          <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-black/75 backdrop-blur-md border border-white/15 shadow-[0_8px_30px_rgba(0,0,0,0.9)]">
            <span className="font-mono text-[10px] font-bold text-amber-300 text-glow-amber tracking-widest">
              #{String(currentProject + 1).padStart(2, "0")}
            </span>
            <div className="w-5 h-px bg-white/20" />
            <span className="font-mono text-[10px] text-white/90 text-glow-subtle tracking-wider font-semibold">
              {proj.createdAt ? new Date(proj.createdAt).getFullYear() : "2024"}
            </span>
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] animate-pulse ml-1" />
          </div>

          {/* Media control pill & timer */}
          <div className="flex items-center gap-2">
            {/* Fit mode toggle (Cover vs Contain) */}
            {hasMedia && (
              <button
                onClick={() => setFitMode((m) => (m === "cover" ? "contain" : "cover"))}
                title={fitMode === "cover" ? "Fit whole image (Contain)" : "Fill container (Cover)"}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/15 hover:border-amber-400/50 text-white/80 hover:text-white transition-all text-[10px] font-mono shadow-[0_8px_25px_rgba(0,0,0,0.85)]"
              >
                {fitMode === "cover" ? (
                  <>
                    <Shrink className="w-3 h-3 text-amber-400" />
                    <span className="hidden sm:inline">Fit</span>
                  </>
                ) : (
                  <>
                    <Expand className="w-3 h-3 text-amber-400" />
                    <span className="hidden sm:inline">Fill</span>
                  </>
                )}
              </button>
            )}

            {/* Lightbox zoom button */}
            {currentImage && (
              <button
                onClick={() => setIsLightboxOpen(true)}
                title="Inspect Full Image"
                className="p-1.5 rounded-full bg-black/75 backdrop-blur-md border border-white/15 hover:border-amber-400/50 text-white/80 hover:text-white transition-all shadow-[0_8px_25px_rgba(0,0,0,0.85)]"
              >
                <Maximize2 className="w-3.5 h-3.5 text-amber-300" />
              </button>
            )}

            {/* Media cycle countdown ring */}
            {totalMedia > 1 && (
              <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/15 shadow-[0_8px_25px_rgba(0,0,0,0.85)]">
                {currentImage?.alt && (
                  <span className="font-mono text-[9px] text-amber-200/90 text-glow-subtle tracking-wider hidden sm:block font-medium">
                    {captionFromAlt(currentImage.alt)}
                  </span>
                )}
                <svg width="22" height="22" className="rotate-[-90deg]">
                  <circle cx="11" cy="11" r="8" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1.8" />
                  <circle
                    cx="11" cy="11" r="8"
                    fill="none"
                    stroke="#FBBF24"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 8}
                    strokeDashoffset={2 * Math.PI * 8 * (1 - mediaProgress)}
                    style={{ transition: "stroke-dashoffset 0.1s linear" }}
                    className="drop-shadow-[0_0_6px_rgba(251,191,36,0.8)]"
                  />
                </svg>
              </div>
            )}
          </div>
        </div>

        {/* ── Bottom area: Enhanced High-Contrast Floating Glass Overlay ───── */}
        <div className="flex flex-col md:flex-row items-end justify-between gap-4 pointer-events-auto">

          {/* Left: Main project information in deep shadow glass container */}
          <div className="relative max-w-xl p-5 sm:p-6 rounded-2xl bg-black/75 backdrop-blur-2xl border border-white/15 shadow-[0_25px_60px_rgba(0,0,0,0.95),0_0_1px_1px_rgba(255,255,255,0.1),inset_0_1px_0_rgba(255,255,255,0.2)]">
            {/* Category / Subtitle with Amber Glow */}
            <p className="font-mono text-[10px] font-bold tracking-[0.16em] text-amber-400 text-glow-amber uppercase mb-1.5">
              {proj.techTags.slice(0, 3).join(" · ")}
            </p>

            {/* Title with Radiant White Glow */}
            <h2 className="font-heading text-xl sm:text-2xl md:text-3xl font-extrabold text-white text-glow-white leading-tight mb-2 tracking-tight">
              {proj.title}
            </h2>

            {/* Summary with High-Contrast Luminous Text */}
            <p className="text-xs sm:text-[13px] text-zinc-100 text-glow-subtle leading-relaxed mb-4 line-clamp-3 font-sans font-normal">
              {proj.summary}
            </p>

            {/* Tech stack tags — glowing pills */}
            <div className="flex flex-wrap gap-1.5 mb-4">
              {proj.techTags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-0.5 rounded-md font-mono text-[10px] bg-white/[0.08] text-white/95 border border-white/20 shadow-[0_0_12px_rgba(255,255,255,0.08)] font-medium"
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Action buttons with glowing shadows */}
            <div className="flex items-center gap-3">
              {proj.liveUrl && (
                <a
                  href={proj.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-zinc-950 font-mono text-xs font-bold tracking-wide shadow-[0_0_25px_rgba(255,255,255,0.6)] hover:shadow-[0_0_35px_rgba(255,255,255,0.9)] hover:bg-zinc-100 transition-all"
                >
                  <span>Live Demo</span>
                  <ExternalLink className="w-3.5 h-3.5 text-amber-600" />
                </a>
              )}
              {proj.repoUrl && (
                <a
                  href={proj.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-900/90 text-white border border-white/20 hover:border-white/40 font-mono text-xs font-medium shadow-[0_4px_20px_rgba(0,0,0,0.8)] hover:text-amber-300 transition-all"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Source Code</span>
                </a>
              )}
            </div>
          </div>

          {/* Right: Floating Spec Card with Deep Shadow */}
          <div className="hidden sm:flex flex-col gap-2.5 flex-shrink-0 w-[190px] rounded-2xl p-4 bg-black/80 backdrop-blur-2xl border border-white/15 shadow-[0_25px_60px_rgba(0,0,0,0.95),0_0_20px_rgba(255,255,255,0.06),inset_0_1px_0_rgba(255,255,255,0.15)]">
            <span className="font-mono text-[10px] font-bold text-amber-400 text-glow-amber tracking-widest uppercase">
              Engineered Specs
            </span>
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-mono text-[10px] text-zinc-400">Deployment</span>
                <span className="font-mono text-[10px] text-white font-semibold text-glow-subtle">
                  {proj.liveUrl ? "Production" : proj.repoUrl ? "Open Source" : "Research IoT"}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="font-mono text-[10px] text-zinc-400">Architecture</span>
                <span className="font-mono text-[10px] text-white font-semibold text-glow-subtle">
                  {proj.techTags.length} Primitives
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="font-mono text-[10px] text-zinc-400">Telemetry</span>
                <span className="font-mono text-[10px] text-emerald-300 font-semibold drop-shadow-[0_0_8px_rgba(52,211,153,0.7)]">
                  {totalMedia} Live Views
                </span>
              </div>
            </div>

            <div className="h-px bg-white/10 my-1" />

            {/* Media thumbnail dots */}
            {totalMedia > 1 && (
              <div className="flex items-center justify-between gap-1 pt-1">
                <span className="font-mono text-[9px] text-zinc-400">Views</span>
                <div className="flex items-center gap-1.5">
                  {mediaList.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        if (rafRef.current) cancelAnimationFrame(rafRef.current);
                        setCurrentMedia(i);
                        startRef.current = null;
                        setMediaProgress(0);
                      }}
                      className="transition-all duration-300 cursor-pointer"
                      style={{
                        height: 4,
                        width: i === currentMedia ? 18 : 5,
                        borderRadius: 2,
                        background: i === currentMedia ? "#FBBF24" : "rgba(255,255,255,0.25)",
                        boxShadow: i === currentMedia ? "0 0 10px rgba(251,191,36,0.9)" : "none",
                      }}
                      aria-label={`View ${i + 1}`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Right edge timeline rail inside a floating dark pill ─────────────── */}
      <div className="absolute right-3.5 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-0 py-3 px-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.85)]">
        {projects.map((p, i) => (
          <div key={p.id} className="flex flex-col items-center">
            <button
              onClick={() => goTo(i)}
              className="relative group flex items-center justify-center w-6 h-6"
              aria-label={p.title}
            >
              <span
                className="rounded-full transition-all duration-300"
                style={{
                  width:  i === currentProject ? 9 : 4,
                  height: i === currentProject ? 9 : 4,
                  background: i === currentProject ? "#FBBF24" : "rgba(255,255,255,0.3)",
                  boxShadow: i === currentProject ? "0 0 14px rgba(251,191,36,0.95)" : "none",
                }}
              />
              {/* Tooltip on hover */}
              <span className="absolute right-8 whitespace-nowrap font-mono text-[10px] font-bold text-white bg-black/90 px-2 py-0.5 rounded border border-white/15 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-lg">
                #{String(i + 1).padStart(2, "0")} {p.title}
              </span>
            </button>
            {i < projects.length - 1 && (
              <div
                className="w-px transition-colors duration-500"
                style={{
                  height: 16,
                  background: i < currentProject ? "rgba(251,191,36,0.5)" : "rgba(255,255,255,0.1)",
                }}
              />
            )}
          </div>
        ))}
      </div>

      {/* ── Bottom navigation controls in sleek dark pill ────────────────────── */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-4 px-5 py-2 rounded-full bg-black/85 backdrop-blur-xl border border-white/15 shadow-[0_15px_40px_rgba(0,0,0,0.95)]">
        <button
          onClick={() => goTo(currentProject - 1)}
          disabled={currentProject === 0}
          className="flex items-center gap-1 font-mono text-xs font-bold text-white/60 hover:text-amber-300 disabled:opacity-20 disabled:pointer-events-none transition-colors tracking-wider"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>PREV</span>
        </button>

        <span className="font-mono text-[11px] font-bold tracking-widest text-white text-glow-subtle">
          <span className="text-amber-400">{String(currentProject + 1).padStart(2, "0")}</span>
          <span className="text-white/30 mx-1">/</span>
          <span className="text-white/60">{String(projects.length).padStart(2, "0")}</span>
        </span>

        <button
          onClick={() => goTo(currentProject + 1)}
          disabled={currentProject === projects.length - 1}
          className="flex items-center gap-1 font-mono text-xs font-bold text-white/60 hover:text-amber-300 disabled:opacity-20 disabled:pointer-events-none transition-colors tracking-wider"
        >
          <span>NEXT</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* ── Lightbox Modal: Inspect Full Resolution Image / Diagram ──────────── */}
      <AnimatePresence>
        {isLightboxOpen && currentImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-black/90 backdrop-blur-xl"
            onClick={() => setIsLightboxOpen(false)}
          >
            <div
              className="relative w-full max-w-5xl h-[85vh] rounded-2xl overflow-hidden border border-white/20 bg-[#0a0a0f] shadow-[0_0_80px_rgba(0,0,0,0.95)] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Lightbox header */}
              <div className="flex items-center justify-between p-4 border-b border-white/10 bg-black/60">
                <div>
                  <h3 className="font-heading text-base font-bold text-white text-glow-white">
                    {proj.title}
                  </h3>
                  <p className="font-mono text-xs text-amber-300">
                    {captionFromAlt(currentImage.alt) || currentImage.alt}
                  </p>
                </div>
                <button
                  onClick={() => setIsLightboxOpen(false)}
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Lightbox image content */}
              <div className="relative flex-1 w-full h-full p-4 flex items-center justify-center bg-[#050508]">
                <Image
                  src={currentImage.url}
                  alt={currentImage.alt ?? proj.title}
                  fill
                  className="object-contain p-2"
                  sizes="95vw"
                />
              </div>

              {/* Lightbox footer gallery thumb selector */}
              {totalMedia > 1 && (
                <div className="flex items-center justify-center gap-2 p-3 border-t border-white/10 bg-black/70 overflow-x-auto">
                  {mediaList.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentMedia(idx)}
                      className={`relative w-16 h-10 rounded-md overflow-hidden border transition-all ${
                        idx === currentMedia
                          ? "border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.8)] scale-105"
                          : "border-white/20 opacity-60 hover:opacity-100"
                      }`}
                    >
                      <Image
                        src={img.url}
                        alt={img.alt ?? `Thumbnail ${idx}`}
                        fill
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
