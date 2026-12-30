import {
  IfcExpressionEvaluationException,
  ReferenceValue,
  SimpleType,
} from "@ifc-expressions/core";
import { validate } from "uuid";

export const UUID_TYPE = new SimpleType("UUID");

export function requireUuid(value: string, parameter: string): string {
  if (!validate(value)) {
    throw new IfcExpressionEvaluationException(
      `Parameter '${parameter}' must be a valid UUID`,
    );
  }
  return value.toLowerCase();
}

export class UuidValue extends ReferenceValue {
  constructor(value: string) {
    super(requireUuid(value, "value"));
  }

  static override of(value: string): UuidValue {
    return new UuidValue(value);
  }

  override getType(): SimpleType {
    return UUID_TYPE;
  }
}
