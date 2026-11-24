"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { CV } from "@prisma/client";
import {
  FileText,
  FileDown,
  ExternalLink,
  Maximize2,
  Minimize2,
  Mail,
  Phone,
  MapPin,
  Eye,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
  Layout,
} from "lucide-react";
import { DEFAULT_INTERACTIVE_CV, type InteractiveCvData } from "@/types/cv";

interface CvSectionProps {
  activeCv?: CV | null;
}

export function CvSection({ activeCv }: CvSectionProps) {
  const [viewMode, setViewMode] = useState<"interactive" | "pdf">("interactive");
  const [isMaximized, setIsMaximized] = useState(false);
  const [pdfZoom, setPdfZoom] = useState(100);

  const rawUrl = activeCv?.fileUrl || "/uploads/Enamul_Full_Stack_Developer_Resume.pdf";
  const versionLabel = activeCv?.versionLabel || "Enamul_Full_Stack_Developer_Resume.pdf";
  const lastUpdated = activeCv?.uploadedAt
    ? new Date(activeCv.uploadedAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Recently Updated";

  // Parse custom interactive data if configured in admin, otherwise default
  const cvData: InteractiveCvData = activeCv?.contentJson
    ? (() => {
        try {
          return { ...DEFAULT_INTERACTIVE_CV, ...JSON.parse(activeCv.contentJson) };
        } catch {
          return DEFAULT_INTERACTIVE_CV;
        }
      })()
    : DEFAULT_INTERACTIVE_CV;

  const getEmbedUrl = (url: string) => {
    if (url.includes("drive.google.com/file/d/")) {
      const match = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      if (match && match[1]) {
        return `https://drive.google.com/file/d/${match[1]}/preview`;
      }
    }
    return url;
  };

  const embedUrl = getEmbedUrl(rawUrl);

  // Close modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isMaximized) {
        setIsMaximized(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMaximized]);

  return (
    <div className="flex flex-col h-full gap-3 overflow-hidden select-text">
      {/* ── Top Action Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-2.5 shrink-0 select-none">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center text-amber-400">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold font-heading text-white">Curriculum Vitae</h2>
            <div className="text-[10px] sm:text-[11px] font-mono text-zinc-400">
              {versionLabel} · <span className="text-zinc-500">{lastUpdated}</span>
            </div>
          </div>
        </div>

        {/* View Mode & Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Toggle View Mode — Clean minimalist buttons without AI sparkles */}
          <div className="flex items-center p-0.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-mono">
            <button
              onClick={() => setViewMode("interactive")}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all cursor-pointer ${
                viewMode === "interactive"
                  ? "bg-amber-500/15 text-amber-300 border border-amber-400/30 font-semibold shadow-sm"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Layout className="w-3.5 h-3.5 text-amber-400" />
              <span>Interactive UI</span>
            </button>

            <button
              onClick={() => setViewMode("pdf")}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all cursor-pointer ${
                viewMode === "pdf"
                  ? "bg-amber-500/15 text-amber-300 border border-amber-400/30 font-semibold shadow-sm"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Raw PDF</span>
            </button>
          </div>

          <button
            onClick={() => setIsMaximized(!isMaximized)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-panel hover:bg-white/[0.08] text-xs font-mono text-zinc-300 hover:text-white transition-colors cursor-pointer"
            title="Expand Fullscreen"
          >
            {isMaximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5 text-zinc-400" />}
            <span>{isMaximized ? "Exit" : "Expand"}</span>
          </button>

          <a
            href={rawUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-xl glass-panel hover:bg-white/[0.08] text-zinc-400 hover:text-white transition-colors"
            title="Open in New Tab"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <a
            href={rawUrl}
            download={versionLabel}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-xl text-xs font-mono font-bold bg-amber-400 hover:bg-amber-300 text-zinc-950 shadow-md shadow-amber-400/15 transition-all active:scale-[0.98]"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </a>
        </div>
      </div>

      {/* ── Main CV Content Area ── */}
      <div className="flex-1 w-full rounded-2xl overflow-hidden glass-panel border border-white/[0.08] bg-[#07080c]/90 relative flex flex-col">
        {viewMode === "interactive" ? (
          /* ══════════════════════════════════════════════════════════
             MODE 1: STRUCTURED MONOCHROMATIC ENGINEERED RESUME
             ══════════════════════════════════════════════════════════ */
          <div className="w-full h-full overflow-y-auto p-5 sm:p-7 md:p-8 space-y-6 text-zinc-200">
            {/* Resume Header */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-white/10">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-white tracking-tight uppercase">
                  {cvData.fullName}
                </h1>
                <div className="text-xs sm:text-sm font-mono text-amber-300 font-medium tracking-wide mt-1">
                  {cvData.title}
                </div>
              </div>

              {/* Contact Chips */}
              <div className="flex flex-wrap gap-2 text-xs font-mono">
                {cvData.email && (
                  <a
                    href={`mailto:${cvData.email}`}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 hover:border-amber-400/40 text-zinc-300 hover:text-white transition-colors"
                  >
                    <Mail className="w-3 h-3 text-amber-400" />
                    <span>{cvData.email}</span>
                  </a>
                )}
                {cvData.phone && (
                  <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 text-zinc-300">
                    <Phone className="w-3 h-3 text-zinc-400" />
                    <span>{cvData.phone}</span>
                  </span>
                )}
                {cvData.location && (
                  <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 text-zinc-300">
                    <MapPin className="w-3 h-3 text-zinc-400" />
                    <span>{cvData.location}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Professional Summary */}
            {cvData.summary && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
                  <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-300 font-bold">
                    Professional Summary
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-zinc-300 font-sans leading-relaxed bg-white/[0.02] p-4 rounded-xl border border-white/[0.05]">
                  {cvData.summary}
                </p>
              </div>
            )}

            {/* Technical Skills Matrix — Clean Monochromatic Tags */}
            {cvData.skillCategories && cvData.skillCategories.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
                  <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-300 font-bold">
                    Technical Skills
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {cvData.skillCategories.map((cat, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.05] space-y-2"
                    >
                      <span className="text-[11px] font-mono text-zinc-400 font-bold uppercase tracking-wider block">
                        {cat.category}:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {cat.items.map((item) => (
                          <span
                            key={item}
                            className="px-2.5 py-1 rounded-md text-[11px] font-mono bg-white/[0.04] border border-white/10 text-zinc-300 hover:border-white/20 transition-colors"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Work Experience */}
            {cvData.experiences && cvData.experiences.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
                  <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-300 font-bold">
                    Work Experience
                  </h3>
                </div>

                <div className="space-y-3">
                  {cvData.experiences.map((exp, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.05] space-y-2"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <h4 className="font-bold text-sm text-white font-heading">
                          {exp.role}{" "}
                          <span className="text-amber-300 font-mono text-xs font-normal">
                            @ {exp.company}
                          </span>
                        </h4>
                        <span className="text-[11px] font-mono text-zinc-400">{exp.period}</span>
                      </div>
                      <ul className="list-disc list-inside text-xs text-zinc-300 font-sans space-y-1.5 leading-relaxed pl-1">
                        {exp.highlights.map((item, hIdx) => (
                          <li key={hIdx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Education */}
            {cvData.education && cvData.education.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
                  <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-300 font-bold">
                    Education
                  </h3>
                </div>

                <div className="space-y-2">
                  {cvData.education.map((edu, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.05] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <h4 className="font-bold text-sm text-white font-heading">
                          {edu.degree}
                        </h4>
                        <div className="text-xs font-mono text-zinc-400">{edu.institution}</div>
                      </div>
                      <span className="text-xs font-mono text-zinc-300 px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/10 self-start sm:self-auto font-medium">
                        {edu.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* ══════════════════════════════════════════════════════════
             MODE 2: SLEEK DARK-FRAMED RAW PDF VIEWER
             ══════════════════════════════════════════════════════════ */
          <div className="w-full h-full flex flex-col bg-[#141419] relative select-none">
            {/* Custom Mini Toolbar */}
            <div className="flex items-center justify-between px-4 py-2 bg-black/60 border-b border-white/10 text-xs font-mono text-zinc-300 shrink-0">
              <div className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-amber-400" />
                <span className="truncate max-w-[220px] sm:max-w-md">{versionLabel}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPdfZoom((z) => Math.max(50, z - 15))}
                  className="p-1 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white cursor-pointer"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-mono w-10 text-center">{pdfZoom}%</span>
                <button
                  onClick={() => setPdfZoom((z) => Math.min(180, z + 15))}
                  className="p-1 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white cursor-pointer"
                  title="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setPdfZoom(100)}
                  className="p-1 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white cursor-pointer"
                  title="Reset Zoom"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Centered Styled PDF Stage */}
            <div className="flex-1 w-full h-full overflow-auto p-4 flex items-center justify-center bg-[#09090b]">
              <div
                className="w-full h-full max-w-4xl rounded-xl overflow-hidden shadow-2xl transition-transform duration-200 border border-white/15"
                style={{ transform: `scale(${pdfZoom / 100})`, transformOrigin: "top center" }}
              >
                <iframe
                  src={`${embedUrl}#toolbar=0&navpanes=0`}
                  title="Official Resume PDF Document"
                  className="w-full h-full min-h-[550px] border-0 bg-white"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Maximized Modal Overlay ── */}
      <AnimatePresence>
        {isMaximized && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            onClick={() => setIsMaximized(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 md:p-8 bg-black/85 backdrop-blur-2xl cursor-pointer select-none"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full h-full max-w-6xl rounded-3xl glass-panel border border-white/20 bg-[#0c0d12]/95 shadow-[0_0_50px_rgba(0,0,0,0.8)] flex flex-col p-4 sm:p-6 gap-3 cursor-default overflow-hidden relative"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center text-amber-400">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-sm sm:text-base font-bold font-heading text-white">{versionLabel}</span>
                    <div className="text-[10px] font-mono text-zinc-400">Fullscreen Document Reader</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={rawUrl}
                    download={versionLabel}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-mono bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold shadow-md shadow-amber-400/15 transition-all cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </a>

                  <button
                    onClick={() => setIsMaximized(false)}
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-zinc-300 hover:text-white flex items-center justify-center font-mono text-sm cursor-pointer transition-all hover:scale-105 active:scale-95"
                    title="Close (Esc)"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 w-full rounded-2xl overflow-hidden bg-black/60 border border-white/10 shadow-inner">
                <iframe
                  src={`${embedUrl}#toolbar=1`}
                  title="Maximized PDF View"
                  className="w-full h-full border-0"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
