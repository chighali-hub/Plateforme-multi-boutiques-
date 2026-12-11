import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useMediaQuery } from "./useMediaQuery";

function Probe() {
  return <p>{useMediaQuery("(min-width: 48rem)") ? "large" : "étroit"}</p>;
}

describe("useMediaQuery", () => {
  it("suit la requête média et ses changements", () => {
    let matches = false;
    const listeners = new Set<() => void>();
    vi.mocked(window.matchMedia).mockImplementation(
      (query: string) =>
        ({
          media: query,
          get matches() {
            return matches;
          },
          addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
          removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
        }) as unknown as MediaQueryList,
    );
    const { unmount } = render(<Probe />);
    expect(screen.getByText("étroit")).toBeVisible();
    act(() => {
      matches = true;
      for (const listener of listeners) listener();
    });
    expect(screen.getByText("large")).toBeVisible();
    unmount();
    expect(listeners.size).toBe(0);
  });
});
