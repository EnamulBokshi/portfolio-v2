"use client";

import { useState, useRef, useEffect } from "react";
import {
  FileText,
  CheckCircle2,
  Upload,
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
} from "lucide-react";
import type { CV } from "@prisma/client";
import {
  uploadCvAction,
  activateCvAction,
  deleteCvAction,
  saveCvContentToActiveAction,
} from "@/actions/cv-actions";
import { DEFAULT_INTERACTIVE_CV, type InteractiveCvData } from "@/types/cv";

interface CvManagerProps {
  initialCvs: CV[];
}

export function CvManager({ initialCvs }: CvManagerProps) {
  const [activeTab, setActiveTab] = useState<"files" | "editor">("files");
  const [cvs, setCvs] = useState<CV[]>(initialCvs);

  // ── PDF File Management State ───────────────────────────────────────────
  const [isUrlModalOpen, setIsUrlModalOpen] = useState(false);
  const [fileUrl, setFileUrl] = useState("");
  const [versionLabel, setVersionLabel] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  // ── Drag & Drop File Upload Handler ─────────────────────────────────────
  const handleFileUpload = async (file: File) => {
    if (!file || !file.name.toLowerCase().endsWith(".pdf")) {
      alert("Please upload a valid PDF document.");
      return;
    }

    setIsUploading(true);
    setUploadSuccessMsg("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/cv/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to upload file");
      }

      // Auto-create and activate the new CV version
      const label = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
      const actionRes = await uploadCvAction({
        fileUrl: data.url,
        versionLabel: label || "Curriculum Vitae",
        contentJson: activeCv?.contentJson || JSON.stringify(resumeData),
      });

      if (actionRes.success && actionRes.cv) {
        setCvs((prev) => [actionRes.cv!, ...prev.map((c) => ({ ...c, isActive: false }))]);
        setUploadSuccessMsg(`Successfully uploaded "${file.name}" as active CV!`);
        setTimeout(() => setUploadSuccessMsg(""), 5000);
      }
    } catch (err: any) {
      console.error("Upload error:", err);
      alert(err.message || "Upload failed. Please try again.");
    } finally {
      setIsUploading(false);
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

    setIsUploading(true);
    const res = await uploadCvAction({
      fileUrl: fileUrl.trim(),
      versionLabel: versionLabel.trim() || `Resume v${cvs.length + 1}.0`,
      contentJson: activeCv?.contentJson || JSON.stringify(resumeData),
    });

    if (res.success && res.cv) {
      setCvs((prev) => [res.cv!, ...prev.map((c) => ({ ...c, isActive: false }))]);
      setFileUrl("");
      setVersionLabel("");
      setIsUrlModalOpen(false);
      setUploadSuccessMsg("New CV version linked successfully!");
      setTimeout(() => setUploadSuccessMsg(""), 5000);
    }
    setIsUploading(false);
  };

  // ── Activate CV ─────────────────────────────────────────────────────────
  const handleActivate = async (id: string) => {
    const res = await activateCvAction(id);
    if (res.success) {
      setCvs((prev) => prev.map((c) => ({ ...c, isActive: c.id === id })));
    }
  };

  // ── Delete CV ───────────────────────────────────────────────────────────
  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this CV record?")) return;
    const res = await deleteCvAction(id);
    if (res.success) {
      setCvs((prev) => prev.filter((c) => c.id !== id));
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

  return (
    <div className="space-y-6 max-w-6xl">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <h1 className="text-2xl font-bold font-heading text-white">CV & Resume Management</h1>
          <p className="text-xs text-zinc-400 font-mono mt-0.5">
            Upload PDF resume files and customize the interactive live resume for the public portfolio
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
            <span>PDF Documents</span>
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

      {uploadSuccessMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-mono flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{uploadSuccessMsg}</span>
        </div>
      )}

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
              accept=".pdf"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileUpload(e.target.files[0]);
                }
              }}
            />

            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-400/20 flex items-center justify-center text-amber-400 mb-4 group-hover:scale-105 transition-transform">
              {isUploading ? (
                <Loader2 className="w-7 h-7 animate-spin" />
              ) : (
                <FileUp className="w-7 h-7" />
              )}
            </div>

            <h3 className="text-base font-bold text-white font-heading mb-1">
              {isUploading ? "Uploading & Storing Resume..." : "Drop your PDF resume here"}
            </h3>
            <p className="text-xs text-zinc-400 font-mono max-w-sm mb-4">
              Drag & drop your updated PDF resume, or <span className="text-amber-300 underline font-semibold">browse file</span> from your computer
            </p>

            <div className="flex items-center gap-2">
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

          {/* CV Versions List */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-zinc-300">
                Uploaded Versions ({cvs.length})
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {cvs.map((cv) => (
                <div
                  key={cv.id}
                  className={`glass-panel rounded-2xl p-5 border transition-all flex flex-col justify-between ${
                    cv.isActive
                      ? "border-amber-400/40 bg-amber-500/[0.04] shadow-[0_0_20px_rgba(251,191,36,0.08)]"
                      : "border-white/10 opacity-80 hover:opacity-100"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-amber-400">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-bold text-sm text-white font-heading">
                            {cv.versionLabel || "CV Document"}
                          </h3>
                          <div className="text-[10px] font-mono text-zinc-400">
                            Uploaded {new Date(cv.uploadedAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>

                      {cv.isActive ? (
                        <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Active</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => handleActivate(cv.id)}
                          className="px-3 py-1 rounded-lg text-xs font-mono text-zinc-300 hover:text-white bg-white/[0.04] hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
                        >
                          Set Active
                        </button>
                      )}
                    </div>

                    <div className="text-xs font-mono text-zinc-400 truncate bg-white/[0.02] p-2 rounded-lg border border-white/[0.04]">
                      {cv.fileUrl}
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-white/5 flex items-center justify-between text-xs font-mono">
                    <a
                      href={cv.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 text-amber-400 hover:text-amber-300 hover:underline"
                    >
                      <span>View Document</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>

                    <button
                      onClick={() => handleDelete(cv.id)}
                      className="p-1.5 text-zinc-500 hover:text-rose-400 hover:bg-white/[0.04] rounded-lg transition-colors cursor-pointer"
                      title="Delete version"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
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
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.03] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400/60 font-sans"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-zinc-400 mb-1">Professional Title</label>
                <input
                  type="text"
                  value={resumeData.title}
                  onChange={(e) => setResumeData({ ...resumeData, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.03] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400/60 font-sans"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-zinc-400 mb-1">Email Address</label>
                <input
                  type="email"
                  value={resumeData.email}
                  onChange={(e) => setResumeData({ ...resumeData, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.03] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400/60 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-zinc-400 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={resumeData.phone}
                  onChange={(e) => setResumeData({ ...resumeData, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.03] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400/60 font-mono"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-mono text-zinc-400 mb-1">Location</label>
                <input
                  type="text"
                  value={resumeData.location}
                  onChange={(e) => setResumeData({ ...resumeData, location: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.03] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400/60 font-sans"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Professional Summary */}
          <div className="glass-panel p-6 rounded-2xl border border-white/10 space-y-4">
            <div className="flex items-center gap-2 border-b border-white/5 pb-3">
              <FileText className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-bold font-mono uppercase tracking-wider text-white">
                Professional Summary
              </h3>
            </div>

            <div>
              <textarea
                rows={4}
                value={resumeData.summary}
                onChange={(e) => setResumeData({ ...resumeData, summary: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/15 text-xs sm:text-sm text-zinc-200 focus:outline-none focus:border-amber-400/60 font-sans leading-relaxed"
                placeholder="Brief summary of your professional expertise and career focus..."
              />
            </div>
          </div>

          {/* Section 3: Technical Skills Matrix */}
          <div className="glass-panel p-6 rounded-2xl border border-white/10 space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold font-mono uppercase tracking-wider text-white">
                  Technical Skills Matrix
                </h3>
              </div>

              <button
                type="button"
                onClick={() => {
                  setResumeData({
                    ...resumeData,
                    skillCategories: [
                      ...resumeData.skillCategories,
                      { category: "New Category", items: ["Skill 1", "Skill 2"] },
                    ],
                  });
                }}
                className="flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-mono text-amber-300 hover:text-white bg-white/[0.04] border border-white/10 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Category</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {resumeData.skillCategories.map((cat, catIdx) => (
                <div
                  key={catIdx}
                  className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.05] space-y-3 relative group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={cat.category}
                      onChange={(e) => {
                        const updated = [...resumeData.skillCategories];
                        updated[catIdx].category = e.target.value;
                        setResumeData({ ...resumeData, skillCategories: updated });
                      }}
                      className="font-mono text-xs font-bold text-amber-300 bg-transparent border-b border-white/10 focus:border-amber-400 outline-none pb-0.5"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const updated = resumeData.skillCategories.filter((_, i) => i !== catIdx);
                        setResumeData({ ...resumeData, skillCategories: updated });
                      }}
                      className="text-zinc-500 hover:text-rose-400 p-1 cursor-pointer"
                      title="Remove category"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono text-zinc-500 mb-1">
                      Skills (comma separated)
                    </label>
                    <input
                      type="text"
                      value={cat.items.join(", ")}
                      onChange={(e) => {
                        const updated = [...resumeData.skillCategories];
                        updated[catIdx].items = e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean);
                        setResumeData({ ...resumeData, skillCategories: updated });
                      }}
                      className="w-full px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 text-xs text-zinc-300 font-mono outline-none focus:border-white/20"
                    />
                  </div>

                  <div className="flex flex-wrap gap-1 pt-1">
                    {cat.items.map((item, iIdx) => (
                      <span
                        key={iIdx}
                        className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/[0.04] border border-white/10 text-zinc-300"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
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
                      ...resumeData.experiences,
                      {
                        role: "Software Engineer",
                        company: "Company Name",
                        period: "2024 — Present",
                        highlights: ["Architected robust web application."],
                      },
                    ],
                  });
                }}
                className="flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-mono text-amber-300 hover:text-white bg-white/[0.04] border border-white/10 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Position</span>
              </button>
            </div>

            <div className="space-y-4">
              {resumeData.experiences.map((exp, expIdx) => (
                <div
                  key={expIdx}
                  className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.05] space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
                      <input
                        type="text"
                        placeholder="Role / Title"
                        value={exp.role}
                        onChange={(e) => {
                          const updated = [...resumeData.experiences];
                          updated[expIdx].role = e.target.value;
                          setResumeData({ ...resumeData, experiences: updated });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 text-xs font-bold text-white outline-none focus:border-amber-400"
                      />
                      <input
                        type="text"
                        placeholder="Company"
                        value={exp.company}
                        onChange={(e) => {
                          const updated = [...resumeData.experiences];
                          updated[expIdx].company = e.target.value;
                          setResumeData({ ...resumeData, experiences: updated });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 text-xs text-amber-300 outline-none focus:border-amber-400 font-mono"
                      />
                      <input
                        type="text"
                        placeholder="Period (e.g. 2023 — Present)"
                        value={exp.period}
                        onChange={(e) => {
                          const updated = [...resumeData.experiences];
                          updated[expIdx].period = e.target.value;
                          setResumeData({ ...resumeData, experiences: updated });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 text-xs text-zinc-400 outline-none focus:border-amber-400 font-mono"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const updated = resumeData.experiences.filter((_, i) => i !== expIdx);
                        setResumeData({ ...resumeData, experiences: updated });
                      }}
                      className="text-zinc-500 hover:text-rose-400 p-1.5 cursor-pointer"
                      title="Remove position"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Highlights Bullet Points */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                        Key Accomplishments / Responsibilities
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...resumeData.experiences];
                          updated[expIdx].highlights.push("New accomplishment detail");
                          setResumeData({ ...resumeData, experiences: updated });
                        }}
                        className="text-[10px] font-mono text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Bullet</span>
                      </button>
                    </div>

                    {exp.highlights.map((bullet, bIdx) => (
                      <div key={bIdx} className="flex items-center gap-2">
                        <span className="text-zinc-600 font-mono text-xs">•</span>
                        <input
                          type="text"
                          value={bullet}
                          onChange={(e) => {
                            const updated = [...resumeData.experiences];
                            updated[expIdx].highlights[bIdx] = e.target.value;
                            setResumeData({ ...resumeData, experiences: updated });
                          }}
                          className="flex-1 px-3 py-1.5 rounded-lg bg-white/[0.02] border border-white/[0.06] text-xs text-zinc-300 font-sans outline-none focus:border-white/20"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...resumeData.experiences];
                            updated[expIdx].highlights = updated[expIdx].highlights.filter(
                              (_, i) => i !== bIdx
                            );
                            setResumeData({ ...resumeData, experiences: updated });
                          }}
                          className="text-zinc-600 hover:text-rose-400 p-1 cursor-pointer"
                          title="Remove bullet"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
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
                  Education & Academic Credentials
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
                        degree: "Degree Name",
                        institution: "University / Institution",
                        status: "Completed",
                      },
                    ],
                  });
                }}
                className="flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-mono text-amber-300 hover:text-white bg-white/[0.04] border border-white/10 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Education</span>
              </button>
            </div>

            <div className="space-y-3">
              {resumeData.education.map((edu, eduIdx) => (
                <div
                  key={eduIdx}
                  className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.05] flex items-center justify-between gap-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
                    <input
                      type="text"
                      placeholder="Degree / Certificate"
                      value={edu.degree}
                      onChange={(e) => {
                        const updated = [...resumeData.education];
                        updated[eduIdx].degree = e.target.value;
                        setResumeData({ ...resumeData, education: updated });
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 text-xs font-bold text-white outline-none focus:border-amber-400"
                    />
                    <input
                      type="text"
                      placeholder="Institution"
                      value={edu.institution}
                      onChange={(e) => {
                        const updated = [...resumeData.education];
                        updated[eduIdx].institution = e.target.value;
                        setResumeData({ ...resumeData, education: updated });
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 text-xs text-zinc-300 outline-none focus:border-amber-400 font-sans"
                    />
                    <input
                      type="text"
                      placeholder="Status / Year"
                      value={edu.status}
                      onChange={(e) => {
                        const updated = [...resumeData.education];
                        updated[eduIdx].status = e.target.value;
                        setResumeData({ ...resumeData, education: updated });
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 text-xs text-zinc-400 outline-none focus:border-amber-400 font-mono"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const updated = resumeData.education.filter((_, i) => i !== eduIdx);
                      setResumeData({ ...resumeData, education: updated });
                    }}
                    className="text-zinc-500 hover:text-rose-400 p-1.5 cursor-pointer"
                    title="Remove education"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Modal for Linking External URL ── */}
      {isUrlModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel border border-white/15 bg-[#121215]/98 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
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
                  disabled={isUploading}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-xs font-mono shadow-md transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isUploading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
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
