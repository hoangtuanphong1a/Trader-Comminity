import { AxiosError } from "axios";

export function getErrorMessage(err: unknown, fallback = "Đã xảy ra lỗi"): string {
  const axiosErr = err as AxiosError<any>;
  return (
    axiosErr?.response?.data?.error?.message ||
    axiosErr?.response?.data?.message ||
    axiosErr?.message ||
    fallback
  );
}
