import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { flattenVariableFont } from "./static";

const read = (path: string): Buffer => readFileSync(new URL(path, import.meta.url));

/** The table tags in an sfnt buffer, in directory order. */
function tables(font: Buffer): string[] {
  const count = font.readUInt16BE(4);
  return Array.from({ length: count }, (_, index) =>
    font.toString("ascii", 12 + index * 16, 16 + index * 16),
  );
}

/** A minimal sfnt whose directory holds the given tags with one byte each. */
function fakeFont(tags: readonly string[]): Buffer {
  const header = Buffer.alloc(12);
  header.writeUInt32BE(0x00010000, 0);
  header.writeUInt16BE(tags.length, 4);
  const records = Buffer.alloc(tags.length * 16);
  const bodies: Buffer[] = [];
  let offset = 12 + tags.length * 16;
  tags.forEach((tag, index) => {
    records.write(tag, index * 16, 4, "ascii");
    records.writeUInt32BE(1, index * 16 + 12);
    records.writeUInt32BE(offset, index * 16 + 8);
    bodies.push(Buffer.alloc(4, 1));
    offset += 4;
  });
  return Buffer.concat([header, records, ...bodies]);
}

describe("the variable-font flattening", () => {
  it("removes every variation table but keeps the outlines", () => {
    for (const path of ["inter/Inter.var.ttf", "fraunces/Fraunces.var.ttf"]) {
      const original = read(path);
      const flat = flattenVariableFont(original);
      const kept = tables(flat);

      expect(kept).not.toContain("fvar");
      expect(kept).not.toContain("gvar");
      expect(kept).not.toContain("avar");
      expect(kept).not.toContain("STAT");
      expect(kept).toEqual(expect.arrayContaining(["glyf", "cmap", "head", "hmtx", "name"]));
      expect(tables(original).length).toBeGreaterThan(kept.length);
      expect(flat.length).toBeLessThan(original.length);
    }
  });

  it("keeps the sfnt magic and a directory that fits its own buffer", () => {
    const flat = flattenVariableFont(read("inter/Inter.var.ttf"));
    expect(flat.readUInt32BE(0)).toBe(0x00010000);
    const count = flat.readUInt16BE(4);
    expect(count).toBe(tables(flat).length);
    for (let index = 0; index < count; index += 1) {
      const record = 12 + index * 16;
      const offset = flat.readUInt32BE(record + 8);
      const length = flat.readUInt32BE(record + 12);
      expect(offset + length).toBeLessThanOrEqual(flat.length);
      expect(offset % 4).toBe(0);
    }
  });

  it("is deterministic and yields the same bytes on a second run", () => {
    const original = read("fraunces/Fraunces.var.ttf");
    expect(flattenVariableFont(original).equals(flattenVariableFont(original))).toBe(true);
  });

  it("rejects a buffer that is not a font", () => {
    expect(() => flattenVariableFont(Buffer.alloc(4))).toThrow(/too short/);
    expect(() => flattenVariableFont(Buffer.alloc(64))).toThrow(/not an sfnt font/);
  });

  it("rejects a directory that points past the end of the buffer", () => {
    const broken = fakeFont(["glyf"]);
    broken.writeUInt32BE(9999, 12 + 8);
    expect(() => flattenVariableFont(broken)).toThrow(/out of bounds/);
  });

  it("rejects a font with nothing left to render", () => {
    expect(() => flattenVariableFont(fakeFont(["fvar", "gvar"]))).toThrow(/no usable tables/);
  });
});
