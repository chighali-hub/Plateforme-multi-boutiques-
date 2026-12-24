import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { formatCountdown, useSecondsUntil } from "./useSecondsUntil";

afterEach(() => vi.useRealTimers());

describe("minuteur", () => {
  it("formate en minutes et secondes", () => {
    expect(formatCountdown(600)).toBe("10:00");
    expect(formatCountdown(65)).toBe("1:05");
    expect(formatCountdown(-3)).toBe("0:00");
  });

  it("décompte chaque seconde jusqu'à 0, et 0 sans échéance", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ deadline }) => useSecondsUntil(deadline), {
      initialProps: { deadline: (Date.now() + 3000) as number | null },
    });
    expect(result.current).toBe(3);
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current).toBe(2);
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current).toBe(0);
    rerender({ deadline: null });
    expect(result.current).toBe(0);
  });
});
