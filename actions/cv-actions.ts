"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import https from "https";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Safe fallback if called outside active Next request lifecycle
  }
}

/**
 * Uploads a buffer to Cloudinary raw or falls back to local public/uploads directory
 */
async function saveFileBuffer(buffer: Buffer, originalName: string): Promise<string> {
  const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = `cv_${timestamp}_${path.parse(safeName).name}`;

  // 1. Try Cloudinary raw upload if CLOUDINARY_URL exists
  const cloudinaryUrl = process.env.CLOUDINARY_URL;
  if (cloudinaryUrl) {
    try {
      const parsed = new URL(cloudinaryUrl.replace("cloudinary://", "http://"));
      const apiKey = parsed.username;
      const apiSecret = parsed.password;
      const cloudName = parsed.hostname;
      const folder = "portfolio/cv";
      const sigStr = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
      const signature = crypto.createHash("sha1").update(sigStr).digest("hex");

      const boundary = "----FormBoundary" + Math.random().toString(36).slice(2);
      const parts = [
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${safeName}"\r\nContent-Type: application/pdf\r\n\r\n`,
        buffer,
        `\r\n--${boundary}\r\nContent-Disposition: form-data; name="api_key"\r\n\r\n${apiKey}\r\n`,
        `--${boundary}\r\nContent-Disposition: form-data; name="timestamp"\r\n\r\n${timestamp}\r\n`,
        `--${boundary}\r\nContent-Disposition: form-data; name="signature"\r\n\r\n${signature}\r\n`,
        `--${boundary}\r\nContent-Disposition: form-data; name="public_id"\r\n\r\n${publicId}\r\n`,
        `--${boundary}\r\nContent-Disposition: form-data; name="folder"\r\n\r\n${folder}\r\n`,
        `--${boundary}--\r\n`,
      ];
      const body = Buffer.concat(parts.map((p) => (Buffer.isBuffer(p) ? p : Buffer.from(p))));

      const cloudRes = await new Promise<{ secure_url?: string }>((resolve, reject) => {
        const req = https.request(
          {
            hostname: "api.cloudinary.com",
            path: `/v1_1/${cloudName}/raw/upload`,
            method: "POST",
            headers: {
              "Content-Type": `multipart/form-data; boundary=${boundary}`,
              "Content-Length": body.length,
            },
          },
          (res) => {
            let data = "";
            res.on("data", (d) => (data += d));
            res.on("end", () => {
              try {
                resolve(JSON.parse(data));
              } catch (e) {
                reject(e);
              }
            });
          }
        );
        req.on("error", reject);
        req.setTimeout(12000, () => {
          req.destroy(new Error("Cloudinary upload timed out"));
        });
        req.write(body);
        req.end();
      });

      if (cloudRes?.secure_url) {
        return cloudRes.secure_url;
      }
    } catch (err) {
      console.warn("Cloudinary upload failed, using local storage fallback:", err);
    }
  }

  // 2. Local filesystem storage fallback
  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const filename = `${timestamp}_${safeName}`;
  const filePath = path.join(uploadsDir, filename);
  fs.writeFileSync(filePath, buffer);
  return `/uploads/${filename}`;
}

/**
 * Direct file upload Server Action for PDF resumes
 */
export async function uploadCvFileAction(formData: FormData) {
  try {
    const file = formData.get("file") as File | null;
    if (!file) {
      return { success: false, error: "No file was selected for upload." };
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      return { success: false, error: "Only PDF files (.pdf) are allowed." };
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const fileUrl = await saveFileBuffer(buffer, file.name);

    // Inherit contentJson from the currently active CV if available
    const currentActiveCv = await prisma.cV.findFirst({
      where: { isActive: true },
      orderBy: { uploadedAt: "desc" },
    });

    // Deactivate previous active CVs
    await prisma.cV.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    });

    const rawLabel = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
    const versionLabel = rawLabel.trim() || "Curriculum Vitae";

    const cv = await prisma.cV.create({
      data: {
        fileUrl,
        versionLabel,
        contentJson: currentActiveCv?.contentJson || null,
        isActive: true,
      },
    });

    safeRevalidate("/admin/cv");
    safeRevalidate("/");
    return {
      success: true,
      cv,
      message: `Successfully uploaded and activated "${file.name}"`,
    };
  } catch (error: any) {
    console.error("Failed to upload CV file action:", error);
    return { success: false, error: error.message || "Failed to upload CV file" };
  }
}

/**
 * Creates/links a CV record via an external or existing URL
 */
export async function uploadCvAction(data: {
  fileUrl: string;
  versionLabel: string;
  contentJson?: string;
}) {
  try {
    // Deactivate previous active CVs
    await prisma.cV.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    });

    const cv = await prisma.cV.create({
      data: {
        fileUrl: data.fileUrl,
        versionLabel: data.versionLabel,
        contentJson: data.contentJson || null,
        isActive: true,
      },
    });

    safeRevalidate("/admin/cv");
    safeRevalidate("/");
    return { success: true, cv };
  } catch (error) {
    console.error("Failed to upload/activate CV:", error);
    return { success: false, error: "Failed to upload CV" };
  }
}

/**
 * Sets a specific CV as Active and deactivates all other versions
 */
export async function activateCvAction(id: string) {
  try {
    await prisma.cV.updateMany({
      data: { isActive: false },
    });

    const cv = await prisma.cV.update({
      where: { id },
      data: { isActive: true },
    });

    safeRevalidate("/admin/cv");
    safeRevalidate("/");
    return { success: true, cv };
  } catch (error) {
    console.error("Failed to activate CV:", error);
    return { success: false, error: "Failed to activate CV" };
  }
}

/**
 * Deactivates a specific CV without deleting it
 */
export async function deactivateCvAction(id: string) {
  try {
    const cv = await prisma.cV.update({
      where: { id },
      data: { isActive: false },
    });

    safeRevalidate("/admin/cv");
    safeRevalidate("/");
    return { success: true, cv };
  } catch (error) {
    console.error("Failed to deactivate CV:", error);
    return { success: false, error: "Failed to deactivate CV" };
  }
}

/**
 * Toggles active/deactive status for a CV
 */
export async function toggleCvActiveAction(id: string) {
  try {
    const existing = await prisma.cV.findUnique({ where: { id } });
    if (!existing) return { success: false, error: "CV not found" };

    if (!existing.isActive) {
      await prisma.cV.updateMany({ data: { isActive: false } });
      const cv = await prisma.cV.update({
        where: { id },
        data: { isActive: true },
      });
      revalidatePath("/admin/cv");
      revalidatePath("/");
      return { success: true, cv };
    } else {
      const cv = await prisma.cV.update({
        where: { id },
        data: { isActive: false },
      });
      revalidatePath("/admin/cv");
      revalidatePath("/");
      return { success: true, cv };
    }
  } catch (error) {
    console.error("Failed to toggle CV active state:", error);
    return { success: false, error: "Failed to update CV status" };
  }
}

/**
 * Permanently deletes a CV record
 */
export async function deleteCvAction(id: string) {
  try {
    await prisma.cV.delete({
      where: { id },
    });

    safeRevalidate("/admin/cv");
    safeRevalidate("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete CV:", error);
    return { success: false, error: "Failed to delete CV" };
  }
}

/**
 * Updates the interactive JSON content for a specific CV
 */
export async function updateCvContentAction(id: string, contentJson: string) {
  try {
    const cv = await prisma.cV.update({
      where: { id },
      data: { contentJson },
    });

    safeRevalidate("/admin/cv");
    safeRevalidate("/");
    return { success: true, cv };
  } catch (error) {
    console.error("Failed to update CV content:", error);
    return { success: false, error: "Failed to update CV content" };
  }
}

/**
 * Saves interactive resume JSON to the currently active CV (or creates one if none exists)
 */
export async function saveCvContentToActiveAction(contentJson: string) {
  try {
    const activeCv = await prisma.cV.findFirst({
      where: { isActive: true },
      orderBy: { uploadedAt: "desc" },
    });

    if (activeCv) {
      const cv = await prisma.cV.update({
        where: { id: activeCv.id },
        data: { contentJson },
      });
      revalidatePath("/admin/cv");
      revalidatePath("/");
      return { success: true, cv };
    } else {
      const cv = await prisma.cV.create({
        data: {
          fileUrl: "/uploads/Enamul_Full_Stack_Developer_Resume.pdf",
          versionLabel: "Enamul_Haque_Resume.pdf",
          contentJson,
          isActive: true,
        },
      });
      revalidatePath("/admin/cv");
      revalidatePath("/");
      return { success: true, cv };
    }
  } catch (error) {
    console.error("Failed to save CV content:", error);
    return { success: false, error: "Failed to save CV content" };
  }
}

