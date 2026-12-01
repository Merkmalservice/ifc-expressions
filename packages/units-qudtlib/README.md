# @ifc-expressions/units-qudtlib

Provides a QUDT-backed unit provider for [@ifc-expressions/units](../units/README.md). It resolves the portable IFC aliases and uses QUDTLib for unit conversion, compatibility, and quantity-kind relationships.

## Installation

Requires Node.js 22 or later. This package uses ES modules.

```sh
npm install @ifc-expressions/core @ifc-expressions/units @ifc-expressions/units-qudtlib
```

## Evaluate a unit conversion

```js
import {
  BuiltinVariableRegistry,
  IfcExpression,
  isExprEvalSuccess,
} from "@ifc-expressions/core";
import { createIfcExpressionUnitsEnvironment } from "@ifc-expressions/units";
import { qudtUnitProvider } from "@ifc-expressions/units-qudtlib";

const environment = createIfcExpressionUnitsEnvironment(qudtUnitProvider);
const builtinVariableRegistry = new BuiltinVariableRegistry(
  environment.builtinDefinitions,
);

const result = IfcExpression.evaluate(
  "$unit.convert(100, $unit.CENTI_METRE, $unit.METRE)",
  {
    resolveElemRef() {
      throw new Error("This example has no IFC model");
    },
    resolvePropRef() {
      throw new Error("This example has no IFC model");
    },
    resolveBuiltinVariable: (name) => environment.resolveBuiltinVariable(name),
  },
  { builtinVariableRegistry },
);

if (isExprEvalSuccess(result)) {
  console.log(result.result.getValue().toString()); // 1
}
```

In an IFC application, use your model's existing element and property resolvers and add the environment's built-in resolver alongside them.

## QUDT catalogs

- `$unit.QUDT.<name>` exposes QUDT unit constants, such as `$unit.QUDT.M`.
- `$measure.QUDT.<name>` exposes QUDT quantity kinds, such as `$measure.QUDT.Length`.
- These names are case-sensitive. Pass the same `builtinVariableRegistry` to `IfcExpressionAutocomplete.complete` to look them up by prefix.

Use portable IFC names such as `$unit.METRE` or `$measure.LENGTH` when expressions need to work with other providers. QUDT catalog names follow the installed upstream catalog and can change between releases.

The package exports the ready-to-use `qudtUnitProvider` and the `QudtUnitProvider` class. It also re-exports `Units`, `QuantityKinds`, `Qudt`, and `Unit`, plus the TypeScript type `QuantityKind`.
