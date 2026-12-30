import {
  BuiltinFunctionDefinition,
  BuiltinVariableDefinition,
  BuiltinVariableRegistry,
  ExprType,
  IfcExpressionEvaluationException,
  Types,
} from "@ifc-expressions/core";
import { v1, v3, v4, v5, v6, v7 } from "uuid";
import { createGuid } from "./guid.js";
import { requireUuid, UUID_TYPE, UuidValue } from "./uuid-value.js";

export interface IfcExpressionUuidEnvironment {
  readonly builtinDefinitions: BuiltinVariableDefinition[];
  resolveBuiltinVariable(name: string): unknown;
}

function argument(label: string, summary: string, type: ExprType) {
  const key = `uuid.arg.${label}`;
  return {
    type,
    documentation: {
      label: { key: key + ".label", fallback: label },
      documentation: { key: key + ".summary", fallback: summary },
    },
  };
}

function defineFunction(
  name: string,
  summary: string,
  implementation: (...args: string[]) => UuidValue | string,
  args: ReturnType<typeof argument>[] = [],
  returnType: ExprType = UUID_TYPE,
) {
  const definition: BuiltinFunctionDefinition = {
    name,
    kind: "function",
    argumentTypes: args.map((arg) => arg.type),
    argumentDocumentation: args.map((arg) => arg.documentation),
    returnType,
    documentation: { key: `uuid.${name}.summary`, fallback: summary },
  };
  return { definition, implementation };
}

function namedGenerator(generate: typeof v3 | typeof v5) {
  return (name: string, namespace: string) => {
    if (typeof name !== "string") {
      throw new IfcExpressionEvaluationException(
        "Parameter 'name' must be a string",
      );
    }
    return new UuidValue(generate(name, requireUuid(namespace, "namespace")));
  };
}

const namedArguments = [
  argument("name", "The exact name to encode", Types.string()),
  argument("namespace", "The UUID of the naming namespace", Types.string()),
];

const functions = [
  defineFunction("v1", "Generate a time-based UUID", () => new UuidValue(v1())),
  defineFunction(
    "v3",
    "Generate a name-based UUID using MD5",
    namedGenerator(v3),
    namedArguments,
  ),
  defineFunction("v4", "Generate a random UUID", () => new UuidValue(v4())),
  defineFunction(
    "v5",
    "Generate a name-based UUID using SHA-1",
    namedGenerator(v5),
    namedArguments,
  ),
  defineFunction(
    "v6",
    "Generate a reordered time-based UUID",
    () => new UuidValue(v6()),
  ),
  defineFunction(
    "v7",
    "Generate a Unix timestamp-based UUID",
    () => new UuidValue(v7()),
  ),
  defineFunction(
    "createGuid",
    "Encode a UUID as a 22-character IFC GlobalId",
    createGuid,
    [
      argument(
        "value",
        "A UUID or UUID string",
        Types.or(UUID_TYPE, Types.string()),
      ),
    ],
    Types.string(),
  ),
];

export function createIfcExpressionUuidEnvironment(): IfcExpressionUuidEnvironment {
  const uuid = Object.fromEntries(
    functions.map(({ definition, implementation }) => [
      definition.name,
      implementation,
    ]),
  );
  // A custom registry replaces the defaults. Keep the IFC types and their reference factories.
  const defaults = BuiltinVariableRegistry.getDefaultRegistry()
    .getDefinitions()
    .map(({ name, type, documentation, createReferenceExpr }) => ({
      name,
      type,
      documentation,
      createReferenceExpr,
    }));
  return {
    builtinDefinitions: [
      ...defaults,
      {
        name: "$uuid",
        documentation: {
          key: "uuid.summary",
          fallback: "UUID generators and IFC GlobalId encoding",
        },
        members: functions.map(({ definition }) => definition),
      },
    ],
    resolveBuiltinVariable(name) {
      return BuiltinVariableRegistry.normalizeName(name) === "UUID"
        ? uuid
        : undefined;
    },
  };
}
