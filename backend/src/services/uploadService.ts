import path from "path";
import fs from "fs/promises";
import crypto from "crypto";
import sharp from "sharp";
import { BadRequestError } from "../utils/errors";

const UPLOAD_ROOT = path.resolve(process.cwd(), "uploads");
const THUMB_DIR = path.join(UPLOAD_ROOT, "thumbnails");
const AVATAR_DIR = path.join(UPLOAD_ROOT, "avatars");
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

let dirReady: Promise<void> | null = null;
function ensureDir(): Promise<void> {
  if (!dirReady) {
    dirReady = fs.mkdir(THUMB_DIR, { recursive: true }).then(() => undefined);
  }
  return dirReady;
}

let avatarDirReady: Promise<void> | null = null;
function ensureAvatarDir(): Promise<void> {
  if (!avatarDirReady) {
    avatarDirReady = fs.mkdir(AVATAR_DIR, { recursive: true }).then(() => undefined);
  }
  return avatarDirReady;
}

export interface UploadedFile {
  buffer: Buffer;
  size: number;
  mimetype: string;
  originalname: string;
}

export async function saveThumbnail(file: UploadedFile): Promise<{ url: string; bytes: number }> {
  await ensureDir();
  if (!file.buffer || file.size === 0) {
    throw new BadRequestError("File rỗng");
  }
  if (!ALLOWED_MIME.has(file.mimetype)) {
    throw new BadRequestError("Chỉ chấp nhận JPEG/PNG/WEBP");
  }

  const id = crypto.randomBytes(12).toString("hex");
  const filename = `${id}.webp`;
  const fullPath = path.join(THUMB_DIR, filename);

  // Resize to max 1280x720, convert to webp, strip metadata
  try {
    await sharp(file.buffer)
      .rotate()
      .resize({ width: 1280, height: 720, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(fullPath);
  } catch {
    throw new BadRequestError("Không xử lý được ảnh");
  }

  const stats = await fs.stat(fullPath);
  return { url: `/uploads/thumbnails/${filename}`, bytes: stats.size };
}

export async function saveAvatar(file: UploadedFile): Promise<{ url: string; bytes: number }> {
  await ensureAvatarDir();
  if (!file.buffer || file.size === 0) {
    throw new BadRequestError("File rỗng");
  }
  if (!ALLOWED_MIME.has(file.mimetype)) {
    throw new BadRequestError("Chỉ chấp nhận JPEG/PNG/WEBP");
  }

  const id = crypto.randomBytes(12).toString("hex");
  const filename = `${id}.webp`;
  const fullPath = path.join(AVATAR_DIR, filename);

  // Square crop to 512x512, convert to webp, strip metadata.
  try {
    await sharp(file.buffer)
      .rotate()
      .resize({ width: 512, height: 512, fit: "cover", position: "centre" })
      .webp({ quality: 85 })
      .toFile(fullPath);
  } catch {
    throw new BadRequestError("Không xử lý được ảnh");
  }

  const stats = await fs.stat(fullPath);
  return { url: `/uploads/avatars/${filename}`, bytes: stats.size };
}

export const UPLOAD_DIR = UPLOAD_ROOT;
