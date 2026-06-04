import path from "path";
import fs from "fs";
import crypto from "crypto";
import multer from "multer";
import { BadRequestError } from "../utils/errors";

const ALLOWED_IMAGE_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_VIDEO_MIME = new Set([
  "video/mp4",
  "video/webm",
  "video/ogg",
  "video/quicktime", // .mov
  "video/x-matroska", // .mkv
]);

// Thumbnails are processed in-memory by sharp (resized to webp). No size cap.
export const thumbnailUpload = multer({
  storage: multer.memoryStorage(),
  // Reject non-image uploads early (defense-in-depth; uploadService re-checks).
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIME.has(file.mimetype)) return cb(null, true);
    cb(new BadRequestError("Chỉ chấp nhận ảnh JPEG/PNG/WEBP"));
  },
});

// Avatars: same in-memory image pipeline (sharp crops to a square webp).
export const avatarUpload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIME.has(file.mimetype)) return cb(null, true);
    cb(new BadRequestError("Chỉ chấp nhận ảnh JPEG/PNG/WEBP"));
  },
});

const VIDEO_DIR = path.resolve(process.cwd(), "uploads", "videos");

// Videos stream straight to disk (memoryStorage would OOM on large files). No size cap.
const videoStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdir(VIDEO_DIR, { recursive: true }, (err) => cb(err, VIDEO_DIR));
  },
  filename: (_req, file, cb) => {
    const ext = (path.extname(file.originalname) || "").toLowerCase().slice(0, 10);
    const safeExt = /^\.[a-z0-9]+$/.test(ext) ? ext : ".mp4";
    cb(null, `${crypto.randomBytes(16).toString("hex")}${safeExt}`);
  },
});

export const videoUpload = multer({
  storage: videoStorage,
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_VIDEO_MIME.has(file.mimetype)) return cb(null, true);
    cb(new BadRequestError("Chỉ chấp nhận video MP4/WEBM/OGG/MOV/MKV"));
  },
});

const DOCUMENT_DIR = path.resolve(process.cwd(), "uploads", "documents");
const ALLOWED_DOC_EXT = new Set([".pdf", ".doc", ".docx", ".md", ".txt", ".rtf", ".ppt", ".pptx", ".xls", ".xlsx"]);

const documentStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdir(DOCUMENT_DIR, { recursive: true }, (err) => cb(err, DOCUMENT_DIR));
  },
  filename: (_req, file, cb) => {
    const ext = (path.extname(file.originalname) || "").toLowerCase().slice(0, 10);
    const safeExt = /^\.[a-z0-9]+$/.test(ext) ? ext : ".bin";
    cb(null, `${crypto.randomBytes(16).toString("hex")}${safeExt}`);
  },
});

// Documents (PDF/Word/Markdown/Text…) stream to disk. Filter by extension (mimetypes vary by OS).
export const documentUpload = multer({
  storage: documentStorage,
  fileFilter: (_req, file, cb) => {
    const ext = (path.extname(file.originalname) || "").toLowerCase();
    if (ALLOWED_DOC_EXT.has(ext)) return cb(null, true);
    cb(new BadRequestError("Định dạng tài liệu không hỗ trợ (PDF/DOC/DOCX/MD/TXT…)"));
  },
});
