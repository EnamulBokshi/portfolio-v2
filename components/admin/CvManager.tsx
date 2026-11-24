"use client";

import { useState, useRef, useEffect } from "react";
import {
  FileText,
  CheckCircle2,
  Trash2,
  ExternalLink,
  Loader2,
  Plus,
  X,
  FileUp,
  Link as LinkIcon,
  Save,
  RotateCcw,
  Briefcase,
  GraduationCap,
  Wrench,
  User,
  Layout,
  Check,
  Eye,
  ZoomIn,
  ZoomOut,
  FileDown,
  AlertCircle,
  ToggleLeft,
} from "lucide-react";
import type { CV } from "@prisma/client";
import {
  uploadCvFileAction,
  uploadCvAction,
  activateCvAction,
  deactivateCvAction,
  deleteCvAction,
  saveCvContentToActiveAction,
} from "@/actions/cv-actions";
import { DEFAULT_INTERACTIVE_CV, type InteractiveCvData } from "@/types/cv";

interface CvManagerProps {
  initialCvs: CV[];
}

interface UploadStatus {
  status: "idle" | "uploading" | "success" | "error";
  fileName: string;
  fileSize?: string;
  message?: string;
  uploadedCv?: CV;
}

export function CvManager({ initialCvs }: CvManagerProps) {
  const [activeTab, setActiveTab] = useState<"files" | "editor">("files");
  const [cvs, setCvs] = useState<CV[]>(initialCvs);

  // ── Upload State Management ─────────────────────────────────────────────
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>({
    status: "idle",
    fileName: "",
  });
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── URL Modal State ─────────────────────────────────────────────────────
  const [isUrlModalOpen, setIsUrlModalOpen] = useState(false);
  const [fileUrl, setFileUrl] = useState("");
  const [versionLabel, setVersionLabel] = useState("");
  const [isSavingUrl, setIsSavingUrl] = useState(false);

  // ── Preview Modal State ─────────────────────────────────────────────────
  const [previewCv, setPreviewCv] = useState<CV | null>(null);
  const [previewZoom, setPreviewZoom] = useState<number>(100);

  // ── Delete Confirmation State ───────────────────────────────────────────
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // ── State Toggle Loading ────────────────────────────────────────────────
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // ── Interactive Resume Content State ────────────────────────────────────
  const activeCv = cvs.find((c) => c.isActive) || cvs[0];
  const [resumeData, setResumeData] = useState<InteractiveCvData>(() => {
    if (activeCv?.contentJson) {
      try {
        return { ...DEFAULT_INTERACTIVE_CV, ...JSON.parse(activeCv.contentJson) };
      } catch {
        return DEFAULT_INTERACTIVE_CV;
      }
    }
    return DEFAULT_INTERACTIVE_CV;
  });

  const [isSavingResume, setIsSavingResume] = useState(false);
  const [resumeSaveSuccess, setResumeSaveSuccess] = useState(false);

  // Keep resume form synced if activeCv changes
  useEffect(() => {
    if (activeCv?.contentJson) {
      try {
        setResumeData({ ...DEFAULT_INTERACTIVE_CV, ...JSON.parse(activeCv.contentJson) });
      } catch {
        // fallback
      }
    }
  }, [activeCv?.id, activeCv?.contentJson]);

  // ── Helper to format Google Drive / cloud URLs for iframe embedding ────
  const getEmbedUrl = (url: string) => {
    if (!url) return "";
    if (url.includes("drive.google.com/file/d/")) {
      return url.replace(/\/view(\?.*)?$/, "/preview");
    }
    return url;
  };

  // ── Direct File Upload Handler (Server Action) ──────────────────────────
  const handleFileUpload = async (file: File) => {
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setUploadStatus({
        status: "error",
        fileName: file.name,
        message: "Only PDF files (.pdf) are supported. Please select a valid PDF.",
      });
      return;
    }

    const sizeFormatted =
      file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.round(file.size / 1024)} KB`;

    setUploadStatus({
      status: "uploading",
      fileName: file.name,
      fileSize: sizeFormatted,
      message: "Uploading and processing PDF resume document...",
    });

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await uploadCvFileAction(formData);

      if (res.success && res.cv) {
        // Auto update local list with the newly active CV
        setCvs((prev) => [res.cv!, ...prev.map((c) => ({ ...c, isActive: false }))]);
        setUploadStatus({
          status: "success",
          fileName: file.name,
          fileSize: sizeFormatted,
          message: `Successfully uploaded and activated "${file.name}"!`,
          uploadedCv: res.cv,
        });
      } else {
        throw new Error(res.error || "Upload failed. Please try again.");
      }
    } catch (err: any) {
      console.error("Upload error:", err);
      setUploadStatus({
        status: "error",
        fileName: file.name,
        message: err.message || "Failed to upload file. Check console or credentials.",
      });
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  // ── Manual URL Link Upload Handler ──────────────────────────────────────
  const handleLinkUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileUrl.trim()) return;

    setIsSavingUrl(true);
    try {
      const res = await uploadCvAction({
        fileUrl: fileUrl.trim(),
        versionLabel: versionLabel.trim() || `Resume v${cvs.length + 1}.0`,
        contentJson: activeCv?.contentJson || JSON.stringify(resumeData),
      });

      if (res.success && res.cv) {
        setCvs((prev) => [res.cv!, ...prev.map((c) => ({ ...c, isActive: false }))]);
        setIsUrlModalOpen(false);
        setFileUrl("");
        setVersionLabel("");
        setUploadStatus({
          status: "success",
          fileName: res.cv.versionLabel || "Linked CV",
          message: "External resume URL linked and activated successfully!",
          uploadedCv: res.cv,
        });
      }
    } catch (err: any) {
      alert(err.message || "Failed to link URL");
    } finally {
      setIsSavingUrl(false);
    }
  };

  // ── Activate CV ─────────────────────────────────────────────────────────
  const handleActivate = async (id: string) => {
    setTogglingId(id);
    try {
      const res = await activateCvAction(id);
      if (res.success && res.cv) {
        setCvs((prev) =>
          prev.map((c) => ({
            ...c,
            isActive: c.id === id,
          }))
        );
      }
    } finally {
      setTogglingId(null);
    }
  };

  // ── Deactivate CV ───────────────────────────────────────────────────────
  const handleDeactivate = async (id: string) => {
    setTogglingId(id);
    try {
      const res = await deactivateCvAction(id);
      if (res.success && res.cv) {
        setCvs((prev) =>
          prev.map((c) => (c.id === id ? { ...c, isActive: false } : c))
        );
      }
    } finally {
      setTogglingId(null);
    }
  };

  // ── Delete CV ───────────────────────────────────────────────────────────
  const confirmDelete = async (id: string) => {
    setIsDeleting(true);
    try {
      const res = await deleteCvAction(id);
      if (res.success) {
        setCvs((prev) => prev.filter((c) => c.id !== id));
        if (previewCv?.id === id) {
          setPreviewCv(null);
        }
      }
    } finally {
      setIsDeleting(false);
      setDeletingId(null);
    }
  };

  // ── Save Interactive Resume Data ────────────────────────────────────────
  const handleSaveResume = async () => {
    setIsSavingResume(true);
    setResumeSaveSuccess(false);

    try {
      const json = JSON.stringify(resumeData);
      const res = await saveCvContentToActiveAction(json);

      if (res.success && res.cv) {
        setCvs((prev) =>
          prev.map((c) => (c.id === res.cv!.id ? { ...c, contentJson: json } : c))
        );
        setResumeSaveSuccess(true);
        setTimeout(() => setResumeSaveSuccess(false), 3500);
      }
    } catch (err) {
      console.error(err);
      alert("Failed to save resume content.");
    } finally {
      setIsSavingResume(false);
    }
  };

  const activeCount = cvs.filter((c) => c.isActive).length;
  const deactiveCount = cvs.length - activeCount;

  return (
    <div className="space-y-6 max-w-6xl">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <h1 className="text-2xl font-bold font-heading text-white">CV & Resume Management</h1>
          <p className="text-xs text-zinc-400 font-mono mt-0.5">
            Upload PDF resume files, manage live states, preview documents, and customize the interactive portfolio resume
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center p-1 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-mono">
          <button
            onClick={() => setActiveTab("files")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeTab === "files"
                ? "bg-amber-400 text-zinc-950 font-bold shadow-sm"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>PDF Documents ({cvs.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("editor")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeTab === "editor"
                ? "bg-amber-400 text-zinc-950 font-bold shadow-sm"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Layout className="w-3.5 h-3.5" />
            <span>Interactive Resume</span>
          </button>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════════
          TAB 1: PDF DOCUMENTS & UPLOAD DROPZONE
          ════════════════════════════════════════════════════════════════════ */}
      {activeTab === "files" && (
        <div className="space-y-6">
          {/* Drag & Drop Upload Zone */}
          <div
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`relative rounded-2xl border-2 border-dashed p-8 transition-all cursor-pointer flex flex-col items-center justify-center text-center group ${
              isDragging
                ? "border-amber-400 bg-amber-500/10 shadow-[0_0_30px_rgba(251,191,36,0.15)]"
                : "border-white/15 bg-white/[0.02] hover:border-amber-400/50 hover:bg-white/[0.04]"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileUpload(e.target.files[0]);
                  e.target.value = ""; // reset for re-uploading same file
                }
              }}
            />

            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-400/20 flex items-center justify-center text-amber-400 mb-4 group-hover:scale-105 transition-transform">
              {uploadStatus.status === "uploading" ? (
                <Loader2 className="w-7 h-7 animate-spin" />
              ) : (
                <FileUp className="w-7 h-7" />
              )}
            </div>

            <h3 className="text-base font-bold text-white font-heading mb-1">
              {uploadStatus.status === "uploading"
                ? `Uploading ${uploadStatus.fileName}...`
                : "Drop your PDF resume here"}
            </h3>
            <p className="text-xs text-zinc-400 font-mono max-w-sm mb-4">
              Drag & drop your updated PDF resume, or{" "}
              <span className="text-amber-300 underline font-semibold">browse file</span> from your computer
            </p>

            <div className="flex items-center gap-3">
              <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest px-2.5 py-1 rounded bg-white/[0.03] border border-white/5">
                PDF only · Max 20MB
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsUrlModalOpen(true);
                }}
                className="text-[11px] font-mono text-amber-400 hover:text-amber-300 underline flex items-center gap-1 cursor-pointer pl-2"
              >
                <LinkIcon className="w-3 h-3" />
                <span>Or link external URL</span>
              </button>
            </div>
          </div>

          {/* ── Real-Time Upload Feedback / Status Callout ── */}
          {uploadStatus.status === "uploading" && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/25 flex items-center justify-between gap-4 animate-pulse">
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 text-amber-400 animate-spin shrink-0" />
                <div>
                  <div className="text-xs font-mono font-bold text-amber-300">
                    Uploading {uploadStatus.fileName} ({uploadStatus.fileSize})
                  </div>
                  <div className="text-[11px] font-mono text-zinc-400">
                    Saving to cloud storage and activating database record...
                  </div>
                </div>
              </div>
            </div>
          )}

          {uploadStatus.status === "success" && (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_0_20px_rgba(16,185,129,0.1)]">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shrink-0">
                  <Check className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-mono font-bold text-emerald-300">
                    {uploadStatus.message}
                  </div>
                  <div className="text-[11px] font-mono text-zinc-400">
                    File size: {uploadStatus.fileSize} · Marked as Active on public portfolio
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {uploadStatus.uploadedCv && (
                  <button
                    onClick={() => {
                      setPreviewCv(uploadStatus.uploadedCv!);
                      setPreviewZoom(100);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold bg-amber-400 hover:bg-amber-300 text-zinc-950 transition-all cursor-pointer shadow-sm"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview Document</span>
                  </button>
                )}
                <button
                  onClick={() => setUploadStatus({ status: "idle", fileName: "" })}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                  title="Dismiss"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {uploadStatus.status === "error" && (
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
                <div>
                  <div className="text-xs font-mono font-bold text-rose-300">
                    Upload Failed: {uploadStatus.fileName}
                  </div>
                  <div className="text-[11px] font-mono text-rose-200/80">
                    {uploadStatus.message}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setUploadStatus({ status: "idle", fileName: "" })}
                className="px-3 py-1 rounded-lg text-xs font-mono bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* ── CV Versions List with State Management ── */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-zinc-200">
                  Uploaded Versions ({cvs.length})
                </h2>
                <p className="text-xs font-mono text-zinc-400">
                  {activeCount} Active · {deactiveCount} Deactivated
                </p>
              </div>

              <div className="text-xs font-mono text-zinc-400 flex items-center gap-3">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span>Active (Live on website)</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-zinc-500" />
                  <span>Deactivated (Archived)</span>
                </span>
              </div>
            </div>

            {cvs.length === 0 ? (
              <div className="text-center py-12 rounded-2xl border border-dashed border-white/10 bg-white/[0.01]">
                <FileText className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
                <p className="text-sm font-mono text-zinc-400 mb-1">No CV documents uploaded yet.</p>
                <p className="text-xs font-mono text-zinc-500">
                  Drop a PDF above to create your first version.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {cvs.map((cv) => {
                  const isBeingToggled = togglingId === cv.id;
                  const isCurrentDelete = deletingId === cv.id;

                  return (
                    <div
                      key={cv.id}
                      className={`glass-panel rounded-2xl p-5 border transition-all flex flex-col justify-between ${
                        cv.isActive
                          ? "border-amber-400/50 bg-amber-500/[0.04] shadow-[0_0_25px_rgba(251,191,36,0.08)]"
                          : "border-white/10 bg-white/[0.02] opacity-85 hover:opacity-100 hover:border-white/20"
                      }`}
                    >
                      <div>
                        {/* Header: Title & Active/Deactive Badge */}
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                                cv.isActive
                                  ? "bg-amber-400/10 border-amber-400/30 text-amber-400"
                                  : "bg-white/[0.04] border-white/10 text-zinc-400"
                              }`}
                            >
                              <FileText className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="font-bold text-sm text-white font-heading truncate">
                                {cv.versionLabel || "CV Document"}
                              </h3>
                              <div className="text-[10px] font-mono text-zinc-400">
                                Uploaded {new Date(cv.uploadedAt).toLocaleDateString()}
                              </div>
                            </div>
                          </div>

                          {/* State Badge */}
                          {cv.isActive ? (
                            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold shadow-[0_0_12px_rgba(16,185,129,0.2)] shrink-0">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                              <span>Active</span>
                            </span>
                          ) : (
                            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono bg-zinc-500/10 border border-zinc-500/20 text-zinc-400 font-medium shrink-0">
                              <span className="w-1.5 h-1.5 rounded-full bg-zinc-500" />
                              <span>Deactivated</span>
                            </span>
                          )}
                        </div>

                        {/* File URL Box */}
                        <div className="text-xs font-mono text-zinc-400 truncate bg-white/[0.02] p-2.5 rounded-xl border border-white/[0.06] mb-4">
                          <span className="text-zinc-500 text-[10px] uppercase block mb-0.5">Source:</span>
                          <span className="select-all">{cv.fileUrl}</span>
                        </div>
                      </div>

                      {/* Controls Footer */}
                      <div className="pt-3 border-t border-white/5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                        {/* Left: Preview & View Buttons */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setPreviewCv(cv);
                              setPreviewZoom(100);
                            }}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/10 text-white border border-white/10 transition-colors cursor-pointer"
                            title="Preview PDF in modal viewer"
                          >
                            <Eye className="w-3.5 h-3.5 text-amber-400" />
                            <span>Preview</span>
                          </button>

                          <a
                            href={cv.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.04] transition-colors"
                            title="Open link in new browser tab"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>

                        {/* Right: State Management & Delete Option */}
                        <div className="flex items-center gap-2">
                          {/* Active / Deactive Toggle Button */}
                          {cv.isActive ? (
                            <button
                              onClick={() => handleDeactivate(cv.id)}
                              disabled={isBeingToggled}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono text-zinc-300 hover:text-amber-300 bg-white/[0.04] hover:bg-amber-500/10 border border-white/10 hover:border-amber-400/30 transition-all cursor-pointer disabled:opacity-50"
                              title="Deactivate this version"
                            >
                              {isBeingToggled ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <ToggleLeft className="w-3.5 h-3.5 text-zinc-400" />
                              )}
                              <span>Deactivate</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => handleActivate(cv.id)}
                              disabled={isBeingToggled}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono text-zinc-950 font-bold bg-amber-400 hover:bg-amber-300 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                              title="Make this version active on website"
                            >
                              {isBeingToggled ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              )}
                              <span>Make Active</span>
                            </button>
                          )}

                          {/* Delete Option with Confirmation */}
                          {isCurrentDelete ? (
                            <div className="flex items-center gap-1 bg-red-500/10 p-1 rounded-lg border border-red-500/30">
                              <span className="text-[10px] text-red-300 px-1">Sure?</span>
                              <button
                                onClick={() => confirmDelete(cv.id)}
                                disabled={isDeleting}
                                className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-500 hover:bg-red-600 text-white cursor-pointer"
                              >
                                {isDeleting ? "..." : "Yes"}
                              </button>
                              <button
                                onClick={() => setDeletingId(null)}
                                className="px-2 py-0.5 rounded text-[10px] bg-white/10 hover:bg-white/20 text-zinc-300 cursor-pointer"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setDeletingId(cv.id)}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-rose-400/80 hover:text-rose-300 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all cursor-pointer"
                              title="Delete this CV version"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          TAB 2: INTERACTIVE RESUME CONTENT EDITOR
          ════════════════════════════════════════════════════════════════════ */}
      {activeTab === "editor" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
            <div>
              <h2 className="text-sm font-bold text-white font-heading">Interactive Resume Details</h2>
              <p className="text-xs text-zinc-400 font-mono">
                Changes saved here update the public interactive view immediately.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (confirm("Reset to default resume template?")) {
                    setResumeData(DEFAULT_INTERACTIVE_CV);
                  }
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono text-zinc-400 hover:text-white bg-white/[0.04] border border-white/10 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Default</span>
              </button>

              <button
                type="button"
                onClick={handleSaveResume}
                disabled={isSavingResume}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-xs font-mono shadow-md shadow-amber-400/15 cursor-pointer disabled:opacity-50 transition-all"
              >
                {isSavingResume ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : resumeSaveSuccess ? (
                  <Check className="w-3.5 h-3.5 text-emerald-950" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>{resumeSaveSuccess ? "Saved!" : "Save Interactive Resume"}</span>
              </button>
            </div>
          </div>

          {/* Section 1: Profile & Contact */}
          <div className="glass-panel p-6 rounded-2xl border border-white/10 space-y-4">
            <div className="flex items-center gap-2 border-b border-white/5 pb-3">
              <User className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-bold font-mono uppercase tracking-wider text-white">
                Personal Information
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono text-zinc-400 mb-1">Full Name</label>
                <input
                  type="text"
                  value={resumeData.fullName}
                  onChange={(e) => setResumeData({ ...resumeData, fullName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.03] border border-white/10 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-zinc-400 mb-1">Professional Title</label>
                <input
                  type="text"
                  value={resumeData.title}
                  onChange={(e) => setResumeData({ ...resumeData, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.03] border border-white/10 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-zinc-400 mb-1">Email Address</label>
                <input
                  type="email"
                  value={resumeData.email}
                  onChange={(e) => setResumeData({ ...resumeData, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.03] border border-white/10 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-zinc-400 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={resumeData.phone}
                  onChange={(e) => setResumeData({ ...resumeData, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.03] border border-white/10 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-mono text-zinc-400 mb-1">Location</label>
                <input
                  type="text"
                  value={resumeData.location}
                  onChange={(e) => setResumeData({ ...resumeData, location: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.03] border border-white/10 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Summary */}
          <div className="glass-panel p-6 rounded-2xl border border-white/10 space-y-4">
            <h3 className="text-sm font-bold font-mono uppercase tracking-wider text-white border-b border-white/5 pb-3">
              Professional Summary
            </h3>
            <textarea
              rows={4}
              value={resumeData.summary}
              onChange={(e) => setResumeData({ ...resumeData, summary: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-sm text-white focus:outline-none focus:border-amber-400 font-sans leading-relaxed"
            />
          </div>

          {/* Section 3: Technical Skills */}
          <div className="glass-panel p-6 rounded-2xl border border-white/10 space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold font-mono uppercase tracking-wider text-white">
                  Technical Skill Categories
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setResumeData({
                    ...resumeData,
                    skillCategories: [
                      ...resumeData.skillCategories,
                      { category: "NEW CATEGORY", items: ["Skill A", "Skill B"] },
                    ],
                  });
                }}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono bg-white/[0.04] hover:bg-white/10 text-amber-400 border border-white/10 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Category</span>
              </button>
            </div>

            <div className="space-y-4">
              {resumeData.skillCategories.map((cat, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="w-full md:w-1/3">
                    <label className="block text-[10px] font-mono text-zinc-500 uppercase">
                      Category Title
                    </label>
                    <input
                      type="text"
                      value={cat.category}
                      onChange={(e) => {
                        const updated = [...resumeData.skillCategories];
                        updated[idx].category = e.target.value;
                        setResumeData({ ...resumeData, skillCategories: updated });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-amber-300 font-mono font-bold"
                    />
                  </div>

                  <div className="w-full md:w-3/5">
                    <label className="block text-[10px] font-mono text-zinc-500 uppercase">
                      Skills (comma separated)
                    </label>
                    <input
                      type="text"
                      value={cat.items.join(", ")}
                      onChange={(e) => {
                        const updated = [...resumeData.skillCategories];
                        updated[idx].items = e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean);
                        setResumeData({ ...resumeData, skillCategories: updated });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-zinc-300 font-mono"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const updated = resumeData.skillCategories.filter((_, i) => i !== idx);
                      setResumeData({ ...resumeData, skillCategories: updated });
                    }}
                    className="p-1.5 text-zinc-500 hover:text-rose-400 self-end md:self-center cursor-pointer"
                    title="Remove Category"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Section 4: Work Experience */}
          <div className="glass-panel p-6 rounded-2xl border border-white/10 space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold font-mono uppercase tracking-wider text-white">
                  Work Experience
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setResumeData({
                    ...resumeData,
                    experiences: [
                      {
                        role: "Software Engineer",
                        company: "Company Name",
                        period: "2024 - Present",
                        highlights: ["Designed scalable backend APIs", "Improved system responsiveness"],
                      },
                      ...resumeData.experiences,
                    ],
                  });
                }}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono bg-white/[0.04] hover:bg-white/10 text-amber-400 border border-white/10 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Experience</span>
              </button>
            </div>

            <div className="space-y-4">
              {resumeData.experiences.map((exp, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-amber-400 font-bold">
                      Position #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = resumeData.experiences.filter((_, i) => i !== idx);
                        setResumeData({ ...resumeData, experiences: updated });
                      }}
                      className="p-1 text-zinc-500 hover:text-rose-400 cursor-pointer"
                      title="Remove Role"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[10px] font-mono text-zinc-500">Role Title</label>
                      <input
                        type="text"
                        value={exp.role}
                        onChange={(e) => {
                          const updated = [...resumeData.experiences];
                          updated[idx].role = e.target.value;
                          setResumeData({ ...resumeData, experiences: updated });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono text-zinc-500">Company</label>
                      <input
                        type="text"
                        value={exp.company}
                        onChange={(e) => {
                          const updated = [...resumeData.experiences];
                          updated[idx].company = e.target.value;
                          setResumeData({ ...resumeData, experiences: updated });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono text-zinc-500">Period</label>
                      <input
                        type="text"
                        value={exp.period}
                        onChange={(e) => {
                          const updated = [...resumeData.experiences];
                          updated[idx].period = e.target.value;
                          setResumeData({ ...resumeData, experiences: updated });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-zinc-300 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono text-zinc-500">
                      Key Highlights (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={exp.highlights.join("\n")}
                      onChange={(e) => {
                        const updated = [...resumeData.experiences];
                        updated[idx].highlights = e.target.value.split("\n").filter(Boolean);
                        setResumeData({ ...resumeData, experiences: updated });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-zinc-300 font-sans"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 5: Education */}
          <div className="glass-panel p-6 rounded-2xl border border-white/10 space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold font-mono uppercase tracking-wider text-white">
                  Education
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setResumeData({
                    ...resumeData,
                    education: [
                      ...resumeData.education,
                      {
                        degree: "Bachelor of Science in Computer Science",
                        institution: "University",
                        status: "Graduated / Enrolled",
                      },
                    ],
                  });
                }}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono bg-white/[0.04] hover:bg-white/10 text-amber-400 border border-white/10 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Education</span>
              </button>
            </div>

            <div className="space-y-4">
              {resumeData.education.map((edu, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-white/[0.02] border border-white/5 grid grid-cols-1 md:grid-cols-3 gap-3 relative"
                >
                  <button
                    type="button"
                    onClick={() => {
                      const updated = resumeData.education.filter((_, i) => i !== idx);
                      setResumeData({ ...resumeData, education: updated });
                    }}
                    className="absolute top-2 right-2 p-1 text-zinc-500 hover:text-rose-400 cursor-pointer"
                    title="Remove Education"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>

                  <div>
                    <label className="block text-[10px] font-mono text-zinc-500">Degree</label>
                    <input
                      type="text"
                      value={edu.degree}
                      onChange={(e) => {
                        const updated = [...resumeData.education];
                        updated[idx].degree = e.target.value;
                        setResumeData({ ...resumeData, education: updated });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono text-zinc-500">Institution</label>
                    <input
                      type="text"
                      value={edu.institution}
                      onChange={(e) => {
                        const updated = [...resumeData.education];
                        updated[idx].institution = e.target.value;
                        setResumeData({ ...resumeData, education: updated });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono text-zinc-500">Status / Years</label>
                    <input
                      type="text"
                      value={edu.status}
                      onChange={(e) => {
                        const updated = [...resumeData.education];
                        updated[idx].status = e.target.value;
                        setResumeData({ ...resumeData, education: updated });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-zinc-300 font-mono"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          FULLSCREEN PDF DOCUMENT PREVIEW MODAL
          ════════════════════════════════════════════════════════════════════ */}
      {previewCv && (
        <div
          onClick={() => setPreviewCv(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 md:p-8 bg-black/85 backdrop-blur-md cursor-pointer select-none"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full h-full max-w-5xl rounded-3xl border border-white/20 bg-[#0c0d12]/95 shadow-[0_0_60px_rgba(0,0,0,0.9)] flex flex-col p-4 sm:p-6 gap-3 cursor-default overflow-hidden relative"
          >
            {/* Header Toolbar */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-400/10 border border-amber-400/25 flex items-center justify-center text-amber-400">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm text-white font-heading">
                      {previewCv.versionLabel || "Resume Document"}
                    </h3>
                    {previewCv.isActive ? (
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                        Active
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-500/20 text-zinc-400 border border-zinc-500/30">
                        Deactivated
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-mono text-zinc-400">
                    Uploaded {new Date(previewCv.uploadedAt).toLocaleDateString()} · {previewCv.fileUrl}
                  </div>
                </div>
              </div>

              {/* Action Controls */}
              <div className="flex items-center gap-2">
                {/* Zoom Controls */}
                <div className="hidden sm:flex items-center gap-1 bg-white/[0.04] border border-white/10 rounded-xl p-1 text-xs font-mono">
                  <button
                    onClick={() => setPreviewZoom((z) => Math.max(70, z - 15))}
                    className="p-1 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white cursor-pointer"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] px-1.5 text-zinc-300 select-none">{previewZoom}%</span>
                  <button
                    onClick={() => setPreviewZoom((z) => Math.min(180, z + 15))}
                    className="p-1 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white cursor-pointer"
                    title="Zoom In"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setPreviewZoom(100)}
                    className="p-1 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white cursor-pointer"
                    title="Reset Zoom"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </div>

                <a
                  href={previewCv.fileUrl}
                  download={previewCv.versionLabel || "Resume.pdf"}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold shadow-md transition-all cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>

                <a
                  href={previewCv.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                  title="Open in new tab"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>

                <button
                  onClick={() => setPreviewCv(null)}
                  className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                  title="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Embedded Document Frame */}
            <div className="flex-1 w-full bg-zinc-950/70 rounded-2xl border border-white/10 overflow-hidden relative flex items-center justify-center">
              <iframe
                src={getEmbedUrl(previewCv.fileUrl)}
                className="w-full h-full border-0 transition-transform origin-top"
                style={{
                  transform: previewZoom !== 100 ? `scale(${previewZoom / 100})` : undefined,
                }}
                title={previewCv.versionLabel || "CV Document Preview"}
              />
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          LINK EXTERNAL RESUME URL MODAL
          ════════════════════════════════════════════════════════════════════ */}
      {isUrlModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl glass-panel p-6 border border-white/15 bg-[#0e1017] shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h2 className="text-base font-bold font-heading text-white">Link External Resume URL</h2>
              <button
                onClick={() => setIsUrlModalOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleLinkUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-mono text-zinc-300 mb-1">Version Label</label>
                <input
                  type="text"
                  value={versionLabel}
                  onChange={(e) => setVersionLabel(e.target.value)}
                  placeholder="e.g. Full-Stack Lead 2026"
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400 font-sans"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-zinc-300 mb-1">
                  Public PDF URL *
                </label>
                <input
                  type="url"
                  required
                  value={fileUrl}
                  onChange={(e) => setFileUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/... or custom CDN URL"
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400 font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsUrlModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/10 text-xs font-mono text-zinc-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingUrl}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-xs font-mono shadow-md transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isSavingUrl && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save & Activate</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
