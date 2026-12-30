import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  BuiltinVariableRegistry,
  IfcElementAccessor,
  IfcExpression,
  IfcExpressionAutocomplete,
  IfcPropertyAccessor,
  isExprEvalError,
  NumericValue,
  StringValue,
} from "@ifc-expressions/core";
import {
  createGuid,
  createIfcExpressionUuidEnvironment,
  UUID_TYPE,
  UuidValue,
} from "@ifc-expressions/uuid";
import { validate, version, v5, NIL } from "uuid";

const namespace = "a72c660a-4be4-4c8f-91b5-b4af2c55af58";
const env = createIfcExpressionUuidEnvironment();
const builtinVariableRegistry = new BuiltinVariableRegistry(
  env.builtinDefinitions,
);

class Property extends IfcPropertyAccessor {
  constructor(value) {
    super();
    this.value = value;
  }
  getValue() {
    return this.value;
  }
}

class Element extends IfcElementAccessor {
  constructor(guid) {
    super();
    this.guid = guid;
  }
  getGuid() {
    return this.guid;
  }
  getIfcPropertyAccessor(name) {
    if (name === "propA") return new Property(StringValue.of("A|B"));
    if (name === "numProp") return new Property(NumericValue.of(42));
  }
}

function context(guid) {
  return {
    resolveBuiltinVariable: env.resolveBuiltinVariable,
    resolveElemRef: () => new Element(guid),
    resolvePropRef: () => new Property(StringValue.of("original")),
  };
}

function evaluate(input, options, ctx = context()) {
  const result = IfcExpression.evaluate(input, ctx, options);
  assert.ok(!isExprEvalError(result), result.message);
  return result.result;
}

test("UUID registration is optional and retains the standard IFC variables", () => {
  assert.ok(isExprEvalError(IfcExpression.evaluate("$uuid.v4()", context())));
  assert.equal(env.resolveBuiltinVariable("other"), undefined);
  assert.equal(
    evaluate("$property.value()", { builtinVariableRegistry }).getValue(),
    "original",
  );
});

const versions = [1, 3, 4, 5, 6, 7];
const named = [3, 5];

describe("$uuid", () => {
  const options = { builtinVariableRegistry };
  const generator = (v) => `$uuid.v${v}`;
  const guid = "$uuid.createGuid";
  const run = (input) => evaluate(input, options);
  const complete = (input) =>
    IfcExpressionAutocomplete.complete(input, input.length, options);
  const error = (input) => {
    const result = IfcExpression.evaluate(input, context(), options);
    assert.ok(isExprEvalError(result), input);
    assert.ok(result.textSpan);
    return result;
  };

  test("UUID calls require the $uuid receiver", () => {
    error("uuidv4()");
    error(`createGuid("${namespace}")`);
    for (const prefix of ["uuidv", "createGuid"]) {
      assert.equal(complete(prefix).items.length, 0);
    }
  });

  for (const v of versions) {
    const fn = generator(v);
    const args = named.includes(v) ? `"sample", "${namespace}"` : "";
    const call = `${fn}(${args})`;
    test(`${fn} returns a typed version ${v} UUID`, () => {
      const value = run(call);
      assert.ok(value instanceof UuidValue);
      assert.equal(value.getType(), UUID_TYPE);
      assert.equal(version(value.getValue()), v);
      const text = run(`${call}.toString()`);
      assert.ok(text instanceof StringValue);
      assert.ok(validate(text.getValue()));
      assert.equal(text.getValue(), text.getValue().toLowerCase());
      assert.equal(version(text.getValue()), v);
      assert.match(
        run(`${guid}(${call})`).getValue(),
        /^[0-3][0-9A-Za-z_$]{21}$/,
      );
      error(`${fn}(${args ? args + "," : ""}1)`);
    });
    if (named.includes(v)) {
      test(`${fn} uses both name and namespace`, () => {
        const original = run(call).toString();
        assert.equal(run(call).toString(), original);
        assert.equal(
          run(`${fn}("sample", "${namespace.toUpperCase()}")`).toString(),
          original,
        );
        assert.notEqual(
          run(`${fn}("other", "${namespace}")`).toString(),
          original,
        );
        assert.notEqual(run(`${fn}("sample", "${NIL}")`).toString(), original);
        assert.equal(run(`${call}.toString()`).getValue(), original);
        assert.match(error(`${fn}("x","bad")`).message, /namespace.*UUID/);
        error(`${fn}()`);
        error(`${fn}("x")`);
        error(`${fn}(1,"${namespace}")`);
        error(`${fn}("x",false)`);
        error(`${fn}("x",${generator(4)}())`);
        assert.match(
          error(`${fn}(toIfcDate("2010-10-10"), "${namespace}")`).message,
          /name.*string/,
        );
      });
    }
  }

  test("createGuid accepts a UUID or string and rejects invalid arguments", () => {
    const result = run(`${guid}("${namespace}")`);
    assert.ok(result instanceof StringValue);
    assert.equal(result.getValue(), createGuid(namespace));
    assert.match(error(`${guid}("bad")`).message, /value.*UUID/);
    error(`${guid}()`);
    error(`${guid}(1)`);
    error(`${guid}("x","y")`);
  });

  test("stable identity across exports keeps the original GlobalId readable", () => {
    const expression = `${guid}(
      ${generator(5)}(
        $element.property("propA").value().toString()
          + "|" + $element.property("numProp").value().toString(),
        "${namespace}"
      )
    )`;
    const expected = createGuid(v5("A|B|42", namespace));
    for (const original of [createGuid(NIL), createGuid(namespace)]) {
      const ctx = context(original);
      assert.equal(evaluate(expression, options, ctx).getValue(), expected);
      assert.equal(
        evaluate("$element.guid()", options, ctx).getValue(),
        original,
      );
    }
  });

  test("nested namespaces distinguish ambiguous delimiter-separated pairs", () => {
    const id = (first, second) =>
      run(
        `$uuid.createGuid($uuid.v5("${second}", $uuid.v5("${first}", "${namespace}").toString()))`,
      ).getValue();
    assert.equal(["A|B", "C"].join("|"), ["A", "B|C"].join("|"));
    assert.notEqual(id("A|B", "C"), id("A", "B|C"));
  });

  for (const fn of [...versions.map(generator), guid]) {
    test(`${fn} completion and signature help`, () => {
      const name = fn.split(".").at(-1);
      const args =
        fn === guid
          ? ["value"]
          : named.some((v) => fn === generator(v))
            ? ["name", "namespace"]
            : [];
      const signature = `${name}(${args.join(", ")})`;
      const item = complete(fn.slice(0, -1)).items.find(
        (item) => item.label === name,
      );
      assert.equal(item.insertText, name + "()");
      assert.ok(item.documentation.startsWith(signature));
      assert.equal(item.returnTypeName, fn === guid ? "string" : "UUID");
      const help = complete(fn + "(").activeHelp;
      assert.equal(help.label, signature);
      assert.equal(help.activeParameterLabel, args[0]);
      if (args.length === 2) {
        const second = complete(fn + '("name", ').activeHelp;
        assert.equal(second.activeParameterIndex, 1);
        assert.equal(second.activeParameterLabel, "namespace");
        assert.ok(second.activeParameterDocumentation);
      }
    });
  }
});
