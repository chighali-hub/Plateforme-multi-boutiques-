import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";

import { mergeRefs } from "./refs";

describe("mergeRefs", () => {
  it("transmet le nœud aux refs objet et fonction, ignore les absentes", () => {
    const object = createRef<string>();
    const callback = vi.fn();
    const merged = mergeRefs<string>(object, callback, undefined, null);
    merged("nœud");
    expect(object.current).toBe("nœud");
    expect(callback).toHaveBeenCalledWith("nœud");
  });
});
