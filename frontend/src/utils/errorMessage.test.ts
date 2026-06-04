import { describe, it, expect } from "vitest";
import { getErrorMessage } from "./errorMessage";

describe("getErrorMessage", () => {
  it("returns nested error.message from { ok:false, error:{ message } }", () => {
    const err = {
      response: { data: { error: { code: "X", message: "Khóa học không tồn tại" } } },
    };
    expect(getErrorMessage(err)).toBe("Khóa học không tồn tại");
  });

  it("falls back to legacy data.message", () => {
    const err = { response: { data: { message: "Legacy oops" } } };
    expect(getErrorMessage(err)).toBe("Legacy oops");
  });

  it("falls back to err.message", () => {
    const err = { message: "Network Error" };
    expect(getErrorMessage(err)).toBe("Network Error");
  });

  it("uses provided fallback when no info available", () => {
    expect(getErrorMessage(undefined, "Fallback")).toBe("Fallback");
    expect(getErrorMessage({}, "Fallback")).toBe("Fallback");
  });

  it("default fallback when nothing given", () => {
    expect(getErrorMessage({})).toBe("Đã xảy ra lỗi");
  });

  it("prefers structured error.message over legacy message", () => {
    const err = {
      response: {
        data: {
          message: "Legacy",
          error: { code: "X", message: "Structured" },
        },
      },
    };
    expect(getErrorMessage(err)).toBe("Structured");
  });
});
