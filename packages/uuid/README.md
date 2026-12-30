# @ifc-expressions/uuid

Generate typed UUIDs and encode them as 22-character IFC GlobalIds in IFC Expressions. The package uses ES modules and requires Node.js 22 or later.

```sh
npm install @ifc-expressions/core@^4.0.1 @ifc-expressions/uuid
```

## Register `$uuid`

Create the UUID environment once. Pass its definitions to the registry and its resolver to the evaluation context. The definitions include the standard `$element` and `$property` roots.

```js
import {
  BuiltinVariableRegistry,
  IfcExpression,
  IfcExpressionAutocomplete,
  isExprEvalSuccess,
} from "@ifc-expressions/core";
import { createIfcExpressionUuidEnvironment } from "@ifc-expressions/uuid";

const env = createIfcExpressionUuidEnvironment();
const options = {
  builtinVariableRegistry: new BuiltinVariableRegistry(env.builtinDefinitions),
};
const context = {
  resolveBuiltinVariable: env.resolveBuiltinVariable,
  resolveElemRef: () => undefined,
  resolvePropRef: () => undefined,
};

const expression = "$uuid.createGuid($uuid.v4())";
const result = IfcExpression.evaluate(expression, context, options);
if (isExprEvalSuccess(result)) {
  console.log(result.result.getValue());
}

const suggestions = IfcExpressionAutocomplete.complete("$uuid.", 6, options);
```

For IFC-backed expressions, delegate element and property lookups to your application's context. Include any custom variable definitions alongside `...env.builtinDefinitions` and delegate unresolved names to the existing resolver.

```js
function withUuid(context) {
  return {
    resolveElemRef: () => context.resolveElemRef(),
    resolvePropRef: () => context.resolvePropRef(),
    resolveBuiltinVariable: (name) =>
      env.resolveBuiltinVariable(name) ??
      context.resolveBuiltinVariable?.(name),
  };
}
```

## Method reference

| Member call                 | Result | Purpose                                   |
| --------------------------- | ------ | ----------------------------------------- |
| `$uuid.v1()`                | UUID   | Time-based UUID                           |
| `$uuid.v3(name, namespace)` | UUID   | Deterministic name-based UUID using MD5   |
| `$uuid.v4()`                | UUID   | Random UUID                               |
| `$uuid.v5(name, namespace)` | UUID   | Deterministic name-based UUID using SHA-1 |
| `$uuid.v6()`                | UUID   | Reordered time-based UUID                 |
| `$uuid.v7()`                | UUID   | Unix timestamp-based UUID                 |
| `$uuid.createGuid(value)`   | String | Encode a UUID as an IFC GlobalId          |

Both `name` and `namespace` are strings. The namespace must be a valid UUID. When using another generator as the namespace, call `.toString()` on its result.

A UUID value has its own expression type, and `.toString()` returns its canonical lowercase representation. Pass a UUID value or UUID string to `createGuid`. Invalid UUIDs produce an expression error naming `namespace` or `value`. Check the result with `isExprEvalSuccess` before using its value.

The JavaScript API also exports `UUID_TYPE`, `UuidValue` and `createGuid`. The [buildingSMART example](https://technical.buildingsmart.org/resources/ifcimplementationguidance/ifc-guid/) encodes the same 128 bits in the IFC alphabet.

```js
import { createGuid, UuidValue } from "@ifc-expressions/uuid";

const value = new UuidValue("f70dd363-bfe3-495d-84a0-2c02dcb7d4d2");
console.log(createGuid(value)); // 3t3TDZl_D9NOIWB0BSjzJI
```

## Stable identities across exports

Choose a fixed namespace and properties that uniquely identify each element. Keep their order and formatting consistent across exports. With `$uuid` registered and an IFC context, the following expression returns the same GlobalId even if the original GlobalId changes.

```text
$uuid.createGuid(
  $uuid.v5(
    $element.property("propA").value().toString()
      + "|" + $element.property("numProp").value().toString(),
    "a72c660a-4be4-4c8f-91b5-b4af2c55af58"
  )
)
```

The last delimiter is unambiguous because the final value is numeric. If both fields can contain `|`, the pairs `("A|B", "C")` and `("A", "B|C")` both produce `A|B|C`. Use an unambiguous encoding or derive a namespace from the first field before encoding the second.

```text
$uuid.createGuid(
  $uuid.v5("C", $uuid.v5("A|B", "a72c660a-4be4-4c8f-91b5-b4af2c55af58").toString())
)
```

The expression returns a string for the calling application. It leaves the IFC model unchanged, and `$element.guid()` still reads the original GlobalId.
