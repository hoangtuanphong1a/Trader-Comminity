import api from "./api";
import type { Certificate, CertificateVerification } from "../types";

/** Certificate endpoints. listMine is auth-scoped; verify + pdf are public. */

export const listMine = () =>
  api.get<{ items: Certificate[] }>("/certificates/mine").then((r) => r.data.items);

export const verify = (code: string) =>
  api
    .get<CertificateVerification>(`/certificates/verify/${encodeURIComponent(code)}`)
    .then((r) => r.data);

/** Public, browser-navigable URL for the certificate PDF (served via the Vite /api proxy). */
export const pdfUrl = (code: string) => `/api/certificates/${encodeURIComponent(code)}.pdf`;
