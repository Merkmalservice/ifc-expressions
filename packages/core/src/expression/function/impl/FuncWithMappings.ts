import { IfcExpressionContext } from "../../../context/IfcExpressionContext.js";
import { ArrayValue } from "../../../value/ArrayValue.js";
import { ExpressionValue } from "../../../value/ExpressionValue.js";
import { Expr } from "../../Expr.js";
import {
  ExprEvalError,
  ExprEvalFunctionEvaluationErrorObj,
  ExprEvalResult,
  ExprEvalStatus,
  ExprEvalSuccessObj,
  isExprEvalSuccess,
} from "../../ExprEvalResult.js";
import { ExprKind } from "../../ExprKind.js";
import { ArrayExpr } from "../../structure/ArrayExpr.js";
import { Func } from "../Func.js";
import { FuncArg } from "../FuncArg.js";
import { FunctionExpr } from "../FunctionExpr.js";
import { FuncArgMappings } from "../arg/FuncArgMappings.js";

type MappingPair = {
  key: ExpressionValue;
  evaluateValue: () => ExprEvalResult<ExpressionValue>;
};

export abstract class FuncWithMappings extends Func {
  private static readonly DEFAULT_ARGUMENT = "defaultValue";
  private readonly mappingsIndex: number;

  protected constructor(
    name: string,
    private readonly mappingsName: string,
    private readonly inputName?: string,
  ) {
    const mappings = new FuncArgMappings(true, mappingsName);
    const fallback = new FuncArg(false, FuncWithMappings.DEFAULT_ARGUMENT);
    super(
      name,
      inputName
        ? [new FuncArg(true, inputName), mappings, fallback]
        : [mappings, fallback],
    );
    this.mappingsIndex = inputName ? 1 : 0;
  }

  evaluateExpressions(
    callingExpr: FunctionExpr,
    argumentExpressions: Array<Expr<ExpressionValue>>,
    ctx: IfcExpressionContext,
    localCtx: Map<string, any>,
  ): ExprEvalResult<ExpressionValue> {
    const mappings = argumentExpressions[this.mappingsIndex];
    if (!mappings) {
      return super.evaluateExpressions(
        callingExpr,
        argumentExpressions,
        ctx,
        localCtx,
      );
    }

    let input: ExpressionValue | undefined;
    if (this.inputName) {
      const inputResult = argumentExpressions[0].evaluate(ctx, localCtx);
      if (!isExprEvalSuccess(inputResult)) {
        return inputResult;
      }
      input = inputResult.result;
    }

    const entries = ArrayExpr.getLiteralElements(mappings);
    let match: ExprEvalResult<ExpressionValue> | undefined;
    if (entries?.length) {
      match = this.findMatch(callingExpr, entries.length, input, (index) => {
        const entry = entries[index];
        const pair = ArrayExpr.getLiteralElements(entry);
        if (pair?.length === 2) {
          const key = pair[0].evaluate(ctx, localCtx);
          if (!isExprEvalSuccess(key)) {
            return key;
          }
          return new ExprEvalSuccessObj({
            key: key.result,
            evaluateValue: () => pair[1].evaluate(ctx, localCtx),
          });
        }

        const value = entry.evaluate(ctx, localCtx);
        return isExprEvalSuccess(value)
          ? this.readValuePair(callingExpr, value.result, index)
          : value;
      });
    } else {
      const result = this.formalArguments[this.mappingsIndex].transformValue(
        callingExpr,
        mappings.evaluate(ctx, localCtx),
      );
      if (!isExprEvalSuccess(result)) {
        return result;
      }
      match = this.findMatchInArray(
        callingExpr,
        result.result as ArrayValue,
        input,
      );
    }

    const fallback = argumentExpressions[this.mappingsIndex + 1];
    return (
      match ??
      (fallback ? fallback.evaluate(ctx, localCtx) : this.noMatch(callingExpr))
    );
  }

  protected calculateResult(
    callingExpr: FunctionExpr,
    evaluatedArguments: Map<string, ExpressionValue>,
  ): ExprEvalResult<ExpressionValue> {
    const mappings = evaluatedArguments.get(this.mappingsName) as ArrayValue;
    const input = this.inputName
      ? evaluatedArguments.get(this.inputName)
      : undefined;
    const match = this.findMatchInArray(callingExpr, mappings, input);
    const fallback = evaluatedArguments.get(FuncWithMappings.DEFAULT_ARGUMENT);
    return (
      match ??
      (fallback == null
        ? this.noMatch(callingExpr)
        : new ExprEvalSuccessObj(fallback))
    );
  }

  protected abstract matches(
    callingExpr: FunctionExpr,
    key: ExpressionValue,
    input: ExpressionValue | undefined,
    index: number,
  ): boolean | ExprEvalError;

  private findMatchInArray(
    callingExpr: FunctionExpr,
    mappings: ArrayValue,
    input: ExpressionValue | undefined,
  ): ExprEvalResult<ExpressionValue> | undefined {
    const entries = mappings.getValue() as ExpressionValue[];
    return this.findMatch(callingExpr, entries.length, input, (index) =>
      this.readValuePair(callingExpr, entries[index], index),
    );
  }

  private readValuePair(
    callingExpr: FunctionExpr,
    entry: ExpressionValue,
    index: number,
  ): ExprEvalResult<MappingPair> {
    const error = FuncArgMappings.checkSingleMapping(callingExpr, entry, index);
    if (error) {
      return error;
    }
    const [key, value] = (entry as ArrayValue).getValue() as ExpressionValue[];
    return new ExprEvalSuccessObj({
      key,
      evaluateValue: () => new ExprEvalSuccessObj(value),
    });
  }

  private findMatch(
    callingExpr: FunctionExpr,
    count: number,
    input: ExpressionValue | undefined,
    readPair: (index: number) => ExprEvalResult<MappingPair>,
  ): ExprEvalResult<ExpressionValue> | undefined {
    for (let index = 0; index < count; index++) {
      const pair = readPair(index);
      if (!isExprEvalSuccess(pair)) {
        return pair;
      }
      const match = this.matches(callingExpr, pair.result.key, input, index);
      if (match === true) {
        return pair.result.evaluateValue();
      }
      if (match !== false) {
        return match;
      }
    }
    return undefined;
  }

  private noMatch(callingExpr: FunctionExpr): ExprEvalError {
    return new ExprEvalFunctionEvaluationErrorObj(
      ExprKind.FUNCTION,
      ExprEvalStatus.UNDEFINED_RESULT,
      "Input value not found in left column. No default return value specified, therefore the result of MAP() is undefined ",
      this.name,
      callingExpr.getTextSpan(),
    );
  }
}
