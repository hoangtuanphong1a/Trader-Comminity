import api from "./api";
import type { User, TwoFactorSetup } from "../types";

/** Account & security endpoints (auth-scoped). The axios client auto-unwraps the { ok, data } envelope. */

export const getMe = () => api.get<User>("/auth/me").then((r) => r.data);

export const updateProfile = (input: {
  fullName?: string;
  phone?: string;
  email?: string;
}) => api.patch<User>("/auth/me", input).then((r) => r.data);

export const uploadAvatar = (file: File) => {
  const fd = new FormData();
  fd.append("file", file);
  return api
    .post<User>("/auth/avatar", fd, { headers: { "Content-Type": "multipart/form-data" } })
    .then((r) => r.data);
};

export const changePassword = (currentPassword: string, newPassword: string) =>
  api
    .post<{ passwordChanged: boolean }>("/auth/change-password", {
      currentPassword,
      newPassword,
    })
    .then((r) => r.data);

export const setup2FA = () =>
  api.post<TwoFactorSetup>("/auth/2fa/setup").then((r) => r.data);

export const activate2FA = (code: string) =>
  api.post<{ twoFactorEnabled: boolean }>("/auth/2fa/activate", { code }).then((r) => r.data);

export const disable2FA = () =>
  api.post<{ twoFactorEnabled: boolean }>("/auth/2fa/disable").then((r) => r.data);
