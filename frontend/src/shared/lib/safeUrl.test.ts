import { describe, expect, it } from "vitest";

import { safeUrl } from "./safeUrl";

describe("safeUrl (08 §3)", () => {
  it("accepte https:, dont wa.me, et tel:", () => {
    expect(safeUrl("https://wa.me/22236123456?text=Bonjour")).toBe(
      "https://wa.me/22236123456?text=Bonjour",
    );
    expect(safeUrl("  https://aicha-mode.mr/  ")).toBe("https://aicha-mode.mr/");
    expect(safeUrl("tel:+22236123456")).toBe("tel:+22236123456");
  });

  it.each([
    "javascript:alert(1)",
    " JavaScript:alert(1)",
    "java\tscript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "http://site.mr",
    "//site.mr",
    "/espace-boutique",
    "mailto:a@b.mr",
    "",
    null,
    undefined,
  ])("refuse %s", (value) => {
    expect(safeUrl(value)).toBeNull();
  });
});
