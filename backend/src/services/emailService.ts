import nodemailer, { Transporter } from "nodemailer";
import { env } from "../config/env";
import { logger } from "../utils/logger";
import { getSetting } from "./settingsService";

let transporter: Transporter | null = null;
let attemptedInit = false;

function getTransporter(): Transporter | null {
  if (attemptedInit) return transporter;
  attemptedInit = true;
  if (!env.SMTP_HOST || !env.SMTP_PORT) {
    logger.info("SMTP not configured — emails will be logged to console");
    return null;
  }
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth:
      env.SMTP_USER && env.SMTP_PASS
        ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
        : undefined,
  });
  return transporter;
}

export interface SendOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

async function send(opts: SendOptions): Promise<{ sent: boolean }> {
  const t = getTransporter();
  if (!t) {
    logger.info(
      { to: opts.to, subject: opts.subject, preview: opts.html.slice(0, 200) },
      "[email:console] would send",
    );
    return { sent: false };
  }
  try {
    await t.sendMail({
      from: env.SMTP_FROM,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
    });
    logger.info({ to: opts.to, subject: opts.subject }, "Email sent");
    return { sent: true };
  } catch (err) {
    logger.error({ err, to: opts.to }, "Failed to send email");
    return { sent: false };
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendWelcomeEmail(opts: {
  to: string;
  fullName: string;
  username: string;
  password: string;
}) {
  const siteName = (await getSetting("site_name")) || "Trader Community";
  const loginUrl = `${env.APP_URL}/login`;
  const subject = `Tài khoản ${siteName} của bạn đã sẵn sàng`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1f2937">
      <h2 style="color:#10b981">Chào ${escapeHtml(opts.fullName)},</h2>
      <p>Quản trị viên đã tạo tài khoản học cho bạn tại <strong>${escapeHtml(siteName)}</strong>.</p>
      <table style="border-collapse:collapse;margin:16px 0">
        <tr>
          <td style="padding:8px 12px;background:#f3f4f6;border:1px solid #e5e7eb"><strong>Username</strong></td>
          <td style="padding:8px 12px;background:#fff;border:1px solid #e5e7eb;font-family:monospace">${escapeHtml(opts.username)}</td>
        </tr>
        <tr>
          <td style="padding:8px 12px;background:#f3f4f6;border:1px solid #e5e7eb"><strong>Mật khẩu tạm</strong></td>
          <td style="padding:8px 12px;background:#fff;border:1px solid #e5e7eb;font-family:monospace">${escapeHtml(opts.password)}</td>
        </tr>
      </table>
      <p style="margin:20px 0">
        <a href="${loginUrl}"
           style="display:inline-block;background:#10b981;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">
          Đăng nhập ngay
        </a>
      </p>
      <p style="font-size:13px;color:#6b7280">
        Vì lý do bảo mật, bạn sẽ được yêu cầu đổi mật khẩu sau khi đăng nhập lần đầu.
      </p>
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0"/>
      <p style="font-size:12px;color:#9ca3af">Email này được gửi tự động, vui lòng không trả lời.</p>
    </div>
  `;
  return send({ to: opts.to, subject, html });
}

export async function sendCertificateEmail(opts: {
  to: string;
  fullName: string;
  courseTitle: string;
  certificateCode: string;
}) {
  const siteName = (await getSetting("site_name")) || "Trader Community";
  const subject = `Chứng chỉ hoàn thành: ${opts.courseTitle}`;
  const downloadUrl = `${env.APP_URL}/api/certificates/${opts.certificateCode}.pdf`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1f2937">
      <h2 style="color:#10b981">Chúc mừng ${escapeHtml(opts.fullName)}!</h2>
      <p>Bạn đã hoàn thành khóa học <strong>${escapeHtml(opts.courseTitle)}</strong> trên ${escapeHtml(siteName)}.</p>
      <p>Mã chứng chỉ: <code>${escapeHtml(opts.certificateCode)}</code></p>
      <p>
        <a href="${downloadUrl}"
           style="display:inline-block;background:#10b981;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">
          Tải chứng chỉ PDF
        </a>
      </p>
    </div>
  `;
  return send({ to: opts.to, subject, html });
}
