/**
 * A variable font flattened to its default instance, for renderers that cannot
 * read the variation tables.
 *
 * `next/og`'s Satori build ships a fontkit that never populates `font.names`, so
 * any font carrying an `fvar` table fails with "Cannot read properties of
 * undefined". Dropping `fvar`, `gvar`, `HVAR`, `MVAR`, `avar` and `STAT` leaves
 * the outlines, metrics and cmap of the default master — exactly what a browser
 * draws for the default weight — so the card keeps the self-hosted faces (D025)
 * without committing a second copy of every font.
 *
 * Nothing is interpreted beyond the sfnt table directory; a buffer that is not a
 * font is rejected instead of silently producing a broken face.
 */
const DROPPED = new Set(["fvar", "gvar", "HVAR", "MVAR", "avar", "STAT", "DSIG"]);

const SFNT_VERSIONS = new Set([0x00010000, 0x74727565, 0x4f54544f]);

interface Table {
  readonly tag: string;
  readonly data: Buffer;
}

function readTables(input: Buffer): Table[] {
  if (input.length < 12) throw new Error("font buffer is too short");
  if (!SFNT_VERSIONS.has(input.readUInt32BE(0))) throw new Error("not an sfnt font");

  const count = input.readUInt16BE(4);
  if (count === 0 || 12 + count * 16 > input.length) {
    throw new Error("font table directory is out of bounds");
  }

  const tables: Table[] = [];
  for (let index = 0; index < count; index += 1) {
    const record = 12 + index * 16;
    const tag = input.toString("ascii", record, record + 4);
    const offset = input.readUInt32BE(record + 8);
    const length = input.readUInt32BE(record + 12);
    if (offset + length > input.length) throw new Error(`font table ${tag} is out of bounds`);
    tables.push({ tag, data: input.subarray(offset, offset + length) });
  }
  return tables;
}

/** The sum a TrueType table record carries: big-endian 32-bit words, zero padded. */
function checksum(data: Buffer): number {
  let sum = 0;
  for (let index = 0; index < data.length; index += 4) {
    let word = 0;
    for (let byte = 0; byte < 4; byte += 1) {
      word = (word << 8) | (data[index + byte] ?? 0);
    }
    sum = (sum + word) >>> 0;
  }
  return sum;
}

export function flattenVariableFont(input: Buffer): Buffer {
  const kept = readTables(input).filter((table) => !DROPPED.has(table.tag));
  if (kept.length === 0) throw new Error("font has no usable tables");

  const header = Buffer.alloc(12);
  input.copy(header, 0, 0, 4);
  header.writeUInt16BE(kept.length, 4);

  const power = 2 ** Math.floor(Math.log2(kept.length));
  header.writeUInt16BE(power * 16, 6);
  header.writeUInt16BE(Math.log2(power), 8);
  header.writeUInt16BE(kept.length * 16 - power * 16, 10);

  const records = Buffer.alloc(kept.length * 16);
  const bodies: Buffer[] = [];
  let offset = 12 + kept.length * 16;

  kept.forEach((table, index) => {
    const record = index * 16;
    const padded = Buffer.alloc(Math.ceil(table.data.length / 4) * 4);
    table.data.copy(padded);

    records.write(table.tag, record, 4, "ascii");
    records.writeUInt32BE(checksum(padded), record + 4);
    records.writeUInt32BE(offset, record + 8);
    records.writeUInt32BE(table.data.length, record + 12);

    bodies.push(padded);
    offset += padded.length;
  });

  return Buffer.concat([header, records, ...bodies]);
}
