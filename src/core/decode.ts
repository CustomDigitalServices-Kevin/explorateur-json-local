import { JsonError } from "./errors";

/** UTF-8, or UTF-16 when a byte order mark or a zero byte in the first character says so. Refuses bytes that do not fit. */
export function decodeText(bytes: Uint8Array) {
  const [first, second] = bytes;
  let encoding = "utf-8";
  if ((first === 0xff && second === 0xfe) || (first && second === 0)) encoding = "utf-16le";
  if ((first === 0xfe && second === 0xff) || (first === 0 && second)) encoding = "utf-16be";
  try {
    return new TextDecoder(encoding, { fatal: true }).decode(bytes);
  } catch {
    throw new JsonError("encoding");
  }
}
