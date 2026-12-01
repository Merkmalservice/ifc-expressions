---
"@ifc-expressions/core": patch
---

Short-circuit boolean function calls and evaluate selections lazily in CHOOSE, MAP, and AT. Errors in skipped operands, mapping results, fallbacks, and array literal elements no longer fail the call.
