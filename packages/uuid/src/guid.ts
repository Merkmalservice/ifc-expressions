import { requireUuid, UuidValue } from "./uuid-value.js";

const alphabet =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$";

export function createGuid(value: UuidValue | string): string {
  const uuid =
    value instanceof UuidValue ? value.getValue() : requireUuid(value, "value");
  const bits = BigInt("0x" + uuid.replaceAll("-", ""));
  // IFC uses the top two bits first, then 21 six-bit groups, including leading zeros.
  let guid = alphabet[Number(bits >> 126n)];
  for (let shift = 120n; shift >= 0n; shift -= 6n) {
    guid += alphabet[Number((bits >> shift) & 63n)];
  }
  return guid;
}
