import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import crypto from "crypto";
import https from "https";
import fs from "fs";
import path from "path";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      console.warn("Upload request rejected: no valid session found");
      return NextResponse.json({ error: "Unauthorized. Please log in again." }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const timestamp = Math.floor(Date.now() / 1000);
    const publicId = `cv_${timestamp}_${path.parse(safeName).name}`;

    // 1. Try Cloudinary raw upload if CLOUDINARY_URL or credentials exist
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

        const cloudRes = await new Promise<{ secure_url?: string; error?: any }>((resolve, reject) => {
          const cloudReq = https.request(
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
          cloudReq.on("error", reject);
          cloudReq.write(body);
          cloudReq.end();
        });

        if (cloudRes.secure_url) {
          return NextResponse.json({
            success: true,
            url: cloudRes.secure_url,
            name: file.name,
            size: file.size,
          });
        }
      } catch (cloudErr) {
        console.warn("Cloudinary upload failed, falling back to local:", cloudErr);
      }
    }

    // 2. Fallback: Save to local public/uploads directory
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    const finalLocalName = `${timestamp}_${safeName}`;
    const filePath = path.join(uploadsDir, finalLocalName);
    fs.writeFileSync(filePath, buffer);

    return NextResponse.json({
      success: true,
      url: `/uploads/${finalLocalName}`,
      name: file.name,
      size: file.size,
    });
  } catch (err: any) {
    console.error("CV upload handler error:", err);
    return NextResponse.json({ error: err.message || "Failed to upload file" }, { status: 500 });
  }
}

