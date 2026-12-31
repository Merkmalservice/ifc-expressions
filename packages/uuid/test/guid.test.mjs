import assert from "node:assert/strict";
import test from "node:test";
import { MAX, NIL } from "uuid";
import { createGuid, UUID_TYPE, UuidValue } from "@ifc-expressions/uuid";

const example = "f70dd363-bfe3-495d-84a0-2c02dcb7d4d2";

test("UUID values retain their own type and canonical spelling", () => {
  const value = UuidValue.of(example.toUpperCase());
  assert.equal(value.getType(), UUID_TYPE);
  assert.equal(UUID_TYPE.getName(), "UUID");
  assert.equal(value.getValue(), example);
  assert.equal(value.toString(), example);
});

test("buildingSMART IFC-GUID example accepts strings and UUID values", () => {
  for (const value of [
    example,
    example.toUpperCase(),
    new UuidValue(example),
  ]) {
    assert.equal(createGuid(value), "3t3TDZl_D9NOIWB0BSjzJI");
  }
});

test("all 128 bits are encoded with fixed width and the IFC alphabet", () => {
  assert.equal(createGuid(NIL), "0".repeat(22));
  assert.equal(createGuid(MAX), "3" + "$".repeat(21));
  assert.equal(
    createGuid("00000000-0000-4000-8000-000000000001"),
    "0000000010080000000001",
  );
});

test("invalid UUID inputs identify the value parameter", () => {
  for (const value of ["", "not-a-uuid", example.slice(1), example + " "]) {
    assert.throws(() => new UuidValue(value), /value.*UUID/);
    assert.throws(() => createGuid(value), /value.*UUID/);
  }
});
