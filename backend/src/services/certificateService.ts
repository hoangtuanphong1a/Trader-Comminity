import crypto from "crypto";
import path from "path";
import { Response } from "express";
import PDFDocument from "pdfkit";
import prisma from "../utils/prisma";
import { NotFoundError } from "../utils/errors";
import { getSetting } from "./settingsService";
import { sendCertificateEmail } from "./emailService";
import { logger } from "../utils/logger";

// Unicode font with full Vietnamese coverage (PDFKit's built-in Helvetica is Latin-1 only,
// which garbles Vietnamese diacritics). Bundled under backend/assets/fonts.
const FONT_DIR = path.resolve(__dirname, "../../assets/fonts");
const FONT_FILES = {
  regular: path.join(FONT_DIR, "BeVietnamPro-Regular.ttf"),
  semibold: path.join(FONT_DIR, "BeVietnamPro-SemiBold.ttf"),
  bold: path.join(FONT_DIR, "BeVietnamPro-Bold.ttf"),
};

function generateCode(): string {
  const random = crypto.randomBytes(6).toString("hex").toUpperCase();
  const yy = new Date().getFullYear().toString().slice(-2);
  return `TC-${yy}-${random}`;
}

export async function issueIfCompleted(userId: number, courseId: number): Promise<void> {
  const uc = await prisma.userCourse.findUnique({
    where: { userId_courseId: { userId, courseId } },
  });
  if (!uc?.completed) return;

  const existing = await prisma.certificate.findUnique({
    where: { userId_courseId: { userId, courseId } },
  });
  if (existing) return;

  const code = generateCode();
  await prisma.certificate.create({ data: { userId, courseId, code } });

  const [user, course] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { fullName: true, email: true },
    }),
    prisma.course.findUnique({
      where: { id: courseId },
      select: { title: true },
    }),
  ]);

  if (user?.email && course) {
    try {
      await sendCertificateEmail({
        to: user.email,
        fullName: user.fullName,
        courseTitle: course.title,
        certificateCode: code,
      });
    } catch (err) {
      logger.error({ err, userId, courseId }, "Failed to send certificate email");
    }
  }
}

export async function listUserCertificates(userId: number) {
  return prisma.certificate.findMany({
    where: { userId },
    include: { course: { select: { id: true, title: true } } },
    orderBy: { issuedAt: "desc" },
  });
}

export async function getCertificateByCode(code: string) {
  return prisma.certificate.findUnique({
    where: { code },
    include: {
      user: { select: { id: true, fullName: true } },
      course: { select: { id: true, title: true } },
    },
  });
}

export async function streamCertificatePdf(
  code: string,
  res: Response,
): Promise<void> {
  const cert = await getCertificateByCode(code);
  if (!cert) throw new NotFoundError("Chứng chỉ không tồn tại");

  const signer = (await getSetting("certificate_signer")) || "Trader Community";
  const siteName = (await getSetting("site_name")) || "Trader Community";

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `inline; filename="certificate-${cert.code}.pdf"`,
  );

  const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 0 });

  // Register the Unicode font; fall back to built-ins if the file is missing (keeps the endpoint alive).
  let FREG = "Helvetica";
  let FSEMI = "Helvetica-Bold";
  let FBOLD = "Helvetica-Bold";
  try {
    doc.registerFont("bvp-reg", FONT_FILES.regular);
    doc.registerFont("bvp-semi", FONT_FILES.semibold);
    doc.registerFont("bvp-bold", FONT_FILES.bold);
    FREG = "bvp-reg";
    FSEMI = "bvp-semi";
    FBOLD = "bvp-bold";
  } catch (err) {
    logger.error({ err }, "Certificate font load failed; falling back to built-in font");
  }

  doc.pipe(res);

  const W = doc.page.width;
  const H = doc.page.height;
  const cx = W / 2;

  // Brand palette (champagne gold + warm ink on cream).
  const GOLD = "#b8923f";
  const GOLD_DEEP = "#8a6d2c";
  const INK = "#1c1408";
  const MUTED = "#6b6453";
  const CREAM = "#fdfbf5";

  // Background + double gold frame
  doc.rect(0, 0, W, H).fill(CREAM);
  doc.lineWidth(2.5).strokeColor(GOLD).rect(28, 28, W - 56, H - 56).stroke();
  doc.lineWidth(0.8).strokeColor(GOLD_DEEP).rect(40, 40, W - 80, H - 80).stroke();

  // Subtle gold corner brackets just inside the inner frame
  const bracket = (x: number, y: number, dx: number, dy: number) => {
    const L = 16;
    doc
      .lineWidth(1.4)
      .strokeColor(GOLD)
      .moveTo(x, y + dy * L)
      .lineTo(x, y)
      .lineTo(x + dx * L, y)
      .stroke();
  };
  bracket(52, 52, 1, 1);
  bracket(W - 52, 52, -1, 1);
  bracket(52, H - 52, 1, -1);
  bracket(W - 52, H - 52, -1, -1);

  // Emblem: gold ring with an upward trend line (matches the brand mark)
  const ey = 92;
  doc.lineWidth(1.6).strokeColor(GOLD).circle(cx, ey, 21).stroke();
  doc
    .lineWidth(2)
    .strokeColor(GOLD_DEEP)
    .moveTo(cx - 10, ey + 6)
    .lineTo(cx - 3, ey - 1)
    .lineTo(cx + 2, ey + 2)
    .lineTo(cx + 10, ey - 6)
    .stroke();
  doc.fillColor(GOLD_DEEP).circle(cx + 10, ey - 6, 1.8).fill();

  // Site name
  doc
    .font(FSEMI)
    .fontSize(11)
    .fillColor(GOLD_DEEP)
    .text(siteName.toUpperCase(), 0, 126, { width: W, align: "center", characterSpacing: 3 });

  // Title
  doc
    .font(FBOLD)
    .fontSize(36)
    .fillColor(INK)
    .text("CHỨNG CHỈ HOÀN THÀNH", 0, 150, { width: W, align: "center" });

  // Divider
  doc.lineWidth(1.2).strokeColor(GOLD).moveTo(cx - 60, 204).lineTo(cx + 60, 204).stroke();

  // "Chứng nhận rằng"
  doc
    .font(FREG)
    .fontSize(13)
    .fillColor(MUTED)
    .text("Chứng nhận rằng", 0, 220, { width: W, align: "center" });

  // Recipient
  doc
    .font(FBOLD)
    .fontSize(29)
    .fillColor(GOLD_DEEP)
    .text(cert.user.fullName, 40, 244, { width: W - 80, align: "center" });

  // "đã hoàn thành khóa học"
  doc
    .font(FREG)
    .fontSize(13)
    .fillColor(MUTED)
    .text("đã hoàn thành khóa học", 0, 290, { width: W, align: "center" });

  // Course title (may wrap)
  const courseStr = `“${cert.course.title}”`;
  doc.font(FSEMI).fontSize(20).fillColor(INK);
  const courseH = doc.heightOfString(courseStr, { width: W - 160, align: "center" });
  doc.text(courseStr, 80, 314, { width: W - 160, align: "center" });

  // Issue line
  const issueDate = cert.issuedAt.toLocaleDateString("vi-VN");
  doc
    .font(FREG)
    .fontSize(10.5)
    .fillColor(MUTED)
    .text(`Cấp ngày ${issueDate}  •  Mã chứng chỉ: ${cert.code}`, 0, 314 + courseH + 22, {
      width: W,
      align: "center",
    });

  // Signer block, bottom-centered
  const sy = H - 96;
  doc.lineWidth(0.8).strokeColor(GOLD).moveTo(cx - 90, sy).lineTo(cx + 90, sy).stroke();
  doc
    .font(FSEMI)
    .fontSize(12)
    .fillColor(INK)
    .text(signer, cx - 110, sy + 7, { width: 220, align: "center" });
  doc
    .font(FREG)
    .fontSize(9)
    .fillColor(MUTED)
    .text("Người ký", cx - 110, sy + 25, { width: 220, align: "center" });

  doc.end();
}
