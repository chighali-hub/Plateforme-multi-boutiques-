import { describe, expect, it } from "vitest";

import { bytesToMegabytes, checkFile, IMAGE_MAX_BYTES, IMAGE_TYPES } from "./files";

const rules = { types: IMAGE_TYPES, maxBytes: IMAGE_MAX_BYTES };

function file(type: string, bytes: number) {
  return new File([new Uint8Array(bytes)], "f", { type });
}

describe("checkFile", () => {
  it("accepte JPEG, PNG et WebP jusqu'à 5 Mo", () => {
    for (const type of IMAGE_TYPES) expect(checkFile(file(type, 10), rules)).toBeNull();
    expect(checkFile(file("image/png", IMAGE_MAX_BYTES), rules)).toBeNull();
  });

  it("refuse un autre type (même avec un nom d'image)", () => {
    expect(checkFile(new File(["x"], "photo.jpg", { type: "application/pdf" }), rules)).toBe(
      "type",
    );
    expect(checkFile(file("image/gif", 10), rules)).toBe("type");
  });

  it("refuse 6 Mo", () => {
    expect(checkFile(file("image/jpeg", 6 * 1024 * 1024), rules)).toBe("size");
  });

  it("convertit en mégaoctets", () => {
    expect(bytesToMegabytes(IMAGE_MAX_BYTES)).toBe(5);
  });
});
