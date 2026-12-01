import { Func } from "../Func.js";
import { ExpressionValue } from "../../../value/ExpressionValue.js";
import {
  ExprEvalResult,
  ExprEvalSuccessObj,
  isExprEvalSuccess,
} from "../../ExprEvalResult.js";
import { ExprType } from "../../../type/ExprType.js";
import { Types } from "../../../type/Types.js";
import { FunctionExpr } from "../FunctionExpr.js";
import { FuncArgNumeric } from "../arg/FuncArgNumeric.js";
import { NumericValue } from "../../../value/NumericValue.js";
import { FuncArgArray } from "../arg/FuncArgArray.js";
import { ArrayValue } from "../../../value/ArrayValue.js";
import { TupleType } from "../../../type/TupleType.js";
import { ArrayType } from "../../../type/ArrayType.js";
import { IfcExpressionContext } from "../../../context/IfcExpressionContext.js";
import { Expr } from "../../Expr.js";
import { ArrayExpr } from "../../structure/ArrayExpr.js";

export class AT extends Func {
  constructor() {
    super("AT", [
      new FuncArgArray(true, "input"),
      new FuncArgNumeric(true, "index"),
    ]);
  }

  evaluateExpressions(
    callingExpr: FunctionExpr,
    argumentExpressions: Array<Expr<ExpressionValue>>,
    ctx: IfcExpressionContext,
    localCtx: Map<string, any>,
  ): ExprEvalResult<ExpressionValue> {
    const [input, index] = argumentExpressions;
    const elements = ArrayExpr.getLiteralElements(input);
    if (!elements || !index) {
      return super.evaluateExpressions(
        callingExpr,
        argumentExpressions,
        ctx,
        localCtx,
      );
    }

    const indexResult = this.formalArguments[1].transformValue(
      callingExpr,
      index.evaluate(ctx, localCtx),
    );
    if (!isExprEvalSuccess(indexResult)) {
      return indexResult;
    }
    const element =
      elements[
        this.resolveIndex(indexResult.result as NumericValue, elements.length)
      ];
    return element
      ? element.evaluate(ctx, localCtx)
      : new ExprEvalSuccessObj(undefined);
  }

  protected calculateResult(
    callingExpr: FunctionExpr,
    evaluatedArguments: Map<string, ExpressionValue>,
  ): ExprEvalResult<ExpressionValue> {
    const inputArray = (
      evaluatedArguments.get("input") as ArrayValue
    ).getValue();
    const index = evaluatedArguments.get("index") as NumericValue;
    const resolvedIndex = this.resolveIndex(index, inputArray.length);
    return new ExprEvalSuccessObj(inputArray[resolvedIndex] as ExpressionValue);
  }

  private resolveIndex(index: NumericValue, length: number): number {
    const numericIndex = index.getValue().toNumber();
    return numericIndex < 0 ? length + numericIndex : numericIndex;
  }

  getReturnType(argumentTypes: Array<ExprType>): ExprType {
    const arrType = argumentTypes[0];
    if (arrType instanceof TupleType) {
      return Types.or(...arrType.getTypes());
    }
    return (arrType as ArrayType).getElementType();
  }
}
