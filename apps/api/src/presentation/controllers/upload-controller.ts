import type { Response } from "express";
import { prisma } from "../../infrastructure/db/prisma.js";
import type { AuthenticatedRequest } from "../middleware/auth.js";

function kindFromMime(mimeType: string) {
  if (mimeType.startsWith("image/")) return "IMAGE";
  if (mimeType.startsWith("audio/")) return "AUDIO";
  if (mimeType.startsWith("video/")) return "VIDEO";
  return "DOCUMENT";
}

export async function uploadFile(req: AuthenticatedRequest, res: Response) {
  const file = req.file;
  if (!file) return res.status(400).json({ error: { code: "FILE_REQUIRED", message: "File is required" } });

  const upload = await prisma.upload.create({
    data: {
      userId: req.user!.id,
      kind: kindFromMime(file.mimetype) as "IMAGE" | "AUDIO" | "VIDEO" | "DOCUMENT",
      originalName: file.originalname,
      mimeType: file.mimetype,
      storageUrl: file.path,
      sizeBytes: BigInt(file.size)
    }
  });
  res.status(201).json({ upload: { ...upload, sizeBytes: upload.sizeBytes.toString() } });
}

export async function listUploads(req: AuthenticatedRequest, res: Response) {
  const uploads = await prisma.upload.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" } });
  res.json({ uploads: uploads.map((upload) => ({ ...upload, sizeBytes: upload.sizeBytes.toString() })) });
}
