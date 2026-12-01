# @ifc-expressions/units-qudtlib

## 0.2.0

### Minor Changes

- 31e37ea: Update to QUDTLib 7.2.0 and the QUDT 3.5.3 catalogs. Some upstream constants were removed. Expressions using removed names, such as `$unit.QUDT.Kilo__FT3` or `$measure.QUDT.PropellantMass`, need to use names available in the new catalogs.

## 0.1.1

### Patch Changes

- dfb7a21: Add provider-backed IFC units and measures, including conversions, comparisons,
  and unit provenance. Add a lazy `EXISTS(expression)` guard, improve completion
  for nested expressions and builtin results, and support coordinated npm releases.
  
  Mixed boolean operators now bind in the order `!`, `&&`, `><`, `||`.
  Parenthesize mixed operators to preserve the evaluation order of an existing
  expression. `EXISTS` is reserved and must be called as `EXISTS(expression)`.
- Updated dependencies [dfb7a21]
  - @ifc-expressions/core@4.0.0
