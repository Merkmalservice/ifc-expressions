# IFC Expressions UUID

`@ifc-expressions/uuid` adds the client builtin `$uuid` to IFC Expressions. You can use it to generate UUIDs and convert them to 22-character IFC GlobalIds.

## Installation

```sh
npm install @ifc-expressions/core@^4.0.1 @ifc-expressions/uuid
```

The package uses ES modules and requires Node.js 22 or later.

## Interface

`createIfcExpressionUuidEnvironment()` returns an `IfcExpressionUuidEnvironment` with two members.

- `builtinDefinitions` defines `$uuid` and its methods for parsing, compilation and autocomplete. It also includes the standard IFC roots `$element` and `$property`.
- `resolveBuiltinVariable(name)` supplies the value of `$uuid` at evaluation time. It returns `undefined` for other names.

## Usage

To use `$uuid` in an expression, pass the definitions to `BuiltinVariableRegistry` and the resolver to your `IfcExpressionContext`.

The following example generates a random UUID and returns its IFC GlobalId. The expression does not refer to an element or a property, so both IFC resolvers can return `undefined`.

```ts
import {
  BuiltinVariableRegistry,
  IfcExpression,
  type IfcExpressionContext,
  isExprEvalSuccess,
} from "@ifc-expressions/core";
import { createIfcExpressionUuidEnvironment } from "@ifc-expressions/uuid";

const env = createIfcExpressionUuidEnvironment();
const builtinVariableRegistry = new BuiltinVariableRegistry(
  env.builtinDefinitions,
);

const ctx: IfcExpressionContext = {
  resolveElemRef: () => undefined,
  resolvePropRef: () => undefined,
  resolveBuiltinVariable: env.resolveBuiltinVariable,
};

const result = IfcExpression.evaluate("$uuid.createGuid($uuid.v4())", ctx, {
  builtinVariableRegistry,
});

if (isExprEvalSuccess(result)) {
  console.log(IfcExpression.unwrapValue(result.result));
}
```

### Using an Existing IFC Context

If you already have an `IfcExpressionContext`, keep its element and property resolvers and delegate builtin names other than `$uuid` to its existing resolver.

```ts
function withUuid(context: IfcExpressionContext): IfcExpressionContext {
  return {
    resolveElemRef: () => context.resolveElemRef(),
    resolvePropRef: () => context.resolvePropRef(),
    resolveBuiltinVariable: (name) =>
      env.resolveBuiltinVariable(name) ??
      context.resolveBuiltinVariable?.(name),
  };
}
```

If you use other client builtins, include their definitions alongside `...env.builtinDefinitions` in the same `BuiltinVariableRegistry`.

## Plain JS Value Unwrapping

The UUID generators return a `UuidValue` of expression type `UUID`. In an expression, use `.toString()` to get the canonical lowercase UUID string. In JavaScript, use `IfcExpression.unwrapValue(...)` on the successful result value.

```ts
const uuid = IfcExpression.evaluate(
  "$uuid.v5('Wall-42', 'a72c660a-4be4-4c8f-91b5-b4af2c55af58')",
  ctx,
  { builtinVariableRegistry },
);

if (isExprEvalSuccess(uuid)) {
  console.log(IfcExpression.unwrapValue(uuid.result));
  // 67901c03-80d7-5638-94c7-e94176e1e17f
}
```

`$uuid.createGuid(...)` returns a `StringValue`. Unwrapping it gives you the 22-character IFC GlobalId.

You can also use `createGuid` directly in JavaScript. It accepts a `UuidValue` or a UUID string. The following example uses the UUID from the [buildingSMART IFC-GUID example](https://technical.buildingsmart.org/resources/ifcimplementationguidance/ifc-guid/).

```ts
import { createGuid, UuidValue } from "@ifc-expressions/uuid";

const value = new UuidValue("f70dd363-bfe3-495d-84a0-2c02dcb7d4d2");
console.log(createGuid(value));
// 3t3TDZl_D9NOIWB0BSjzJI
```

## Autocomplete

Pass the same `builtinVariableRegistry` you use for evaluation to `IfcExpressionAutocomplete.complete(...)`.

```ts
import { IfcExpressionAutocomplete } from "@ifc-expressions/core";

const completion = IfcExpressionAutocomplete.complete("$uuid.v", 7, {
  builtinVariableRegistry,
});

console.log(completion.items.map((item) => item.label));
// ["v1", "v3", "v4", "v5", "v6", "v7"]
```

When the cursor is inside a method call, `activeHelp` contains the signature and the active parameter's label and documentation.

```ts
const input = "$uuid.v5('Wall-42', ";
const { activeHelp } = IfcExpressionAutocomplete.complete(input, input.length, {
  builtinVariableRegistry,
});

console.log(activeHelp?.label);
// v5(name, namespace)
console.log(activeHelp?.activeParameterLabel);
// namespace
```

## Quick Reference

Generate a random UUID

`$uuid.v4()`

Get the canonical string representation of a random UUID

`$uuid.v4().toString()`

Generate a new IFC GlobalId

`$uuid.createGuid($uuid.v4())`

Convert an existing UUID to an IFC GlobalId

`$uuid.createGuid('f70dd363-bfe3-495d-84a0-2c02dcb7d4d2')`

Generate the same UUID for the same name and namespace

`$uuid.v5('Wall-42', 'a72c660a-4be4-4c8f-91b5-b4af2c55af58')`

### Stable GlobalIds Across Exports

If the original GlobalId changes between exports, you can derive a stable GlobalId from properties that uniquely identify the element. Use a fixed namespace and keep the order and formatting of the property values the same across exports.

```text
$uuid.createGuid(
  $uuid.v5(
    $element.property('propA').value().toString()
      + '|' + $element.property('numProp').value().toString(),
    'a72c660a-4be4-4c8f-91b5-b4af2c55af58'
  )
)
```

In this example, `numProp` is numeric, so the last `|` separates the two values unambiguously. If both values can contain `|`, the pairs `('A|B', 'C')` and `('A', 'B|C')` both produce `'A|B|C'`. You can use the first value to generate a namespace for the second value.

```text
$uuid.createGuid(
  $uuid.v5('C', $uuid.v5('A|B', 'a72c660a-4be4-4c8f-91b5-b4af2c55af58').toString())
)
```

The expression returns the calculated GlobalId to your application. The IFC model remains unchanged, and `$element.guid()` still returns the original GlobalId.

## UUID Methods

| Method                      | Return type | Description                                |
| --------------------------- | ----------- | ------------------------------------------ |
| `$uuid.v1()`                | `UUID`      | Time-based UUID                            |
| `$uuid.v3(name, namespace)` | `UUID`      | Name-based UUID using MD5                  |
| `$uuid.v4()`                | `UUID`      | Random UUID                                |
| `$uuid.v5(name, namespace)` | `UUID`      | Name-based UUID using SHA-1                |
| `$uuid.v6()`                | `UUID`      | Time-based UUID with a reordered timestamp |
| `$uuid.v7()`                | `UUID`      | Unix timestamp-based UUID                  |
| `$uuid.createGuid(value)`   | `string`    | Encode a UUID as an IFC GlobalId           |

- `name` and `namespace` are strings. The namespace must be a valid UUID. If you generate the namespace in the expression, call `.toString()` on the generated UUID.
- `value` can be a UUID or a UUID string. An invalid UUID produces an evaluation error that identifies the affected parameter, `namespace` or `value`.
- Use the exported `UUID_TYPE` when declaring a UUID argument or return type for your own client builtins.
