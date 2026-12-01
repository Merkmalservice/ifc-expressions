# @ifc-expressions/units

Adds typed `$unit` and `$measure` built-ins to IFC Expressions. The package defines the portable IFC catalog and delegates conversion, equality, and quantity-kind hierarchy to a provider supplied by the application.

## Installation

Requires Node.js 22 or later. This package uses ES modules.

```sh
npm install @ifc-expressions/core @ifc-expressions/units
```

Supply an `IfcExpressionUnitProvider`. For a ready-to-use provider, see [@ifc-expressions/units-qudtlib](../units-qudtlib/README.md).

## Connect an evaluation context

Create one units environment for the provider. Register its definitions with the core parser, evaluator, and autocomplete, and use its resolver in the evaluation context.

```js
import { BuiltinVariableRegistry, IfcExpression } from "@ifc-expressions/core";
import { createIfcExpressionUnitsEnvironment } from "@ifc-expressions/units";

function createUnitsEvaluator(provider, context) {
  const environment = createIfcExpressionUnitsEnvironment(provider);
  const builtinVariableRegistry = new BuiltinVariableRegistry(
    environment.builtinDefinitions,
  );

  const evaluationContext = {
    resolveElemRef: (...args) => context.resolveElemRef(...args),
    resolvePropRef: (...args) => context.resolvePropRef(...args),
    resolveBuiltinVariable(name) {
      return (
        environment.resolveBuiltinVariable(name) ??
        context.resolveBuiltinVariable?.(name)
      );
    },
  };

  return {
    environment,
    builtinVariableRegistry,
    evaluate: (expression) =>
      IfcExpression.evaluate(expression, evaluationContext, {
        builtinVariableRegistry,
      }),
  };
}
```

If your application registers additional built-ins, include their definitions in the same registry. `evaluate` returns the core evaluation result, which includes either a typed value or a structured error.

## Expression examples

| Expression | Result |
| --- | --- |
| `$unit.convert(100, $unit.CENTI_METRE, $unit.METRE)` | `1` |
| `$unit.isConvertible($unit.CENTI_METRE, $unit.METRE)` | `TRUE` |
| `$measure.isSubKindOf($measure.LENGTH, $measure.LENGTH)` | `TRUE` |

Use `IFC_PORTABLE_UNIT_NAMES` and `IFC_PORTABLE_MEASURE_NAMES` to discover the portable names. A custom provider must resolve every name in both lists and implement unit and measure equality, conversion, compatibility, and hierarchy checks. A provider can also supply its own named catalogs for lookup and autocomplete.

When exposing units from a model, create references through the same units environment. For example, use `environment.createExplicitUnit(providerUnit)` for a unit specified on a property and `environment.createProjectUnit(providerUnit)` for a project unit. Expressions can inspect the source with predicates such as `isExplicitUnit()` and `isProjectUnit()`.
