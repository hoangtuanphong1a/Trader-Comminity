import speakeasy from "speakeasy";
import qrcode from "qrcode";

const ISSUER = "Trader Community";

export interface TwoFactorSetup {
  secret: string;
  otpauthUrl: string;
  qrDataUrl: string;
}

export async function generateTwoFactorSetup(username: string): Promise<TwoFactorSetup> {
  const secret = speakeasy.generateSecret({
    name: `${ISSUER}:${username}`,
    issuer: ISSUER,
    length: 20,
  });
  const otpauthUrl = secret.otpauth_url!;
  const qrDataUrl = await qrcode.toDataURL(otpauthUrl);
  return { secret: secret.base32, otpauthUrl, qrDataUrl };
}

export function verifyTwoFactorCode(secret: string, code: string): boolean {
  return speakeasy.totp.verify({
    secret,
    encoding: "base32",
    token: code,
    window: 1,
  });
}
