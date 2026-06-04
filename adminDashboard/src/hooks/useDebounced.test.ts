import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useDebounced } from "./useDebounced";

describe("useDebounced", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("returns initial value immediately", () => {
    const { result } = renderHook(() => useDebounced("hello", 300));
    expect(result.current).toBe("hello");
  });

  it("debounces updates by the given delay", () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounced(value, 300),
      { initialProps: { value: "a" } },
    );
    rerender({ value: "b" });
    expect(result.current).toBe("a");
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(result.current).toBe("a");
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(result.current).toBe("b");
  });

  it("resets the timer when value changes again quickly", () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounced(value, 300),
      { initialProps: { value: "a" } },
    );
    rerender({ value: "b" });
    act(() => vi.advanceTimersByTime(200));
    rerender({ value: "c" });
    act(() => vi.advanceTimersByTime(200));
    expect(result.current).toBe("a"); // still original, not "b"
    act(() => vi.advanceTimersByTime(150));
    expect(result.current).toBe("c");
  });
});
