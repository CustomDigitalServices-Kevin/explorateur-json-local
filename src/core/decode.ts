import { JsonError } from "./errors";

/** UTF-8, or UTF-16 when a byte order mark says so. Refuses bytes that do not fit. */
export function decodeText(bytes: Uint8Array) {
  const [first, second] = bytes;
  let encoding = "utf-8";
  if (first === 0xff && second === 0xfe) encoding = "utf-16le";
  if (first === 0xfe && second === 0xff) encoding = "utf-16be";
  try {
    return new TextDecoder(encoding, { fatal: true }).decode(bytes);
  } catch {
    throw new JsonError("encoding");
  }
}
