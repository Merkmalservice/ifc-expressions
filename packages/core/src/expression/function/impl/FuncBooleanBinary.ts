import { BooleanValue } from "../../../value/BooleanValue.js";
import { Func } from "../Func.js";
import { ExpressionValue } from "../../../value/ExpressionValue.js";
import {
  ExprEvalResult,
  ExprEvalSuccessObj,
  isExprEvalSuccess,
} from "../../ExprEvalResult.js";
import { Types } from "../../../type/Types.js";
import { ExprType } from "../../../type/ExprType.js";
import { FunctionExpr } from "../FunctionExpr.js";
import { FuncArgLogicalOrBoolean } from "../arg/FuncArgLogicalOrBoolean.js";
import { Logical, LogicalValue } from "../../../value/LogicalValue.js";
import { IfcExpressionContext } from "../../../context/IfcExpressionContext.js";
import { Expr } from "../../Expr.js";

type BooleanOperand = BooleanValue | LogicalValue;
type BooleanOperation = "and" | "or" | "implies" | "xor";

export class FuncBooleanBinary extends Func {
  private static readonly KEY_LEFT = "left";
  private static readonly KEY_RIGHT = "right";
  private readonly methodName: BooleanOperation;

  constructor(name: string, methodName: BooleanOperation) {
    super(name, [
      new FuncArgLogicalOrBoolean(true, FuncBooleanBinary.KEY_LEFT),
      new FuncArgLogicalOrBoolean(true, FuncBooleanBinary.KEY_RIGHT),
    ]);
    this.methodName = methodName;
  }

  getReturnType(argumentTypes: Array<ExprType>): ExprType {
    return Types.or(...argumentTypes);
  }

  evaluateExpressions(
    callingExpr: FunctionExpr,
    argumentExpressions: Array<Expr<ExpressionValue>>,
    ctx: IfcExpressionContext,
    localCtx: Map<string, any>,
  ): ExprEvalResult<ExpressionValue> {
    const [leftExpression, rightExpression] = argumentExpressions;
    if (!leftExpression || !rightExpression) {
      return super.evaluateExpressions(
        callingExpr,
        argumentExpressions,
        ctx,
        localCtx,
      );
    }

    const leftResult = this.formalArguments[0].transformValue(
      callingExpr,
      leftExpression.evaluate(ctx, localCtx),
    );
    if (!isExprEvalSuccess(leftResult)) {
      return leftResult;
    }

    const left = leftResult.result as BooleanOperand;
    const shortCircuit = this.getShortCircuitValue(left.getValue());
    if (shortCircuit !== undefined) {
      if (
        shortCircuit === LogicalValue.UNKNOWN_VALUE ||
        left instanceof LogicalValue
      ) {
        return new ExprEvalSuccessObj(LogicalValue.of(shortCircuit));
      }

      // An ambiguous right operand may determine the boxed result type.
      const rightType = rightExpression.getType();
      if (Types.isLogical(rightType)) {
        return new ExprEvalSuccessObj(LogicalValue.of(shortCircuit));
      }
      if (Types.isBoolean(rightType)) {
        return new ExprEvalSuccessObj(BooleanValue.of(shortCircuit));
      }
    }

    const rightResult = this.formalArguments[1].transformValue(
      callingExpr,
      rightExpression.evaluate(ctx, localCtx),
    );
    if (!isExprEvalSuccess(rightResult)) {
      return rightResult;
    }
    return this.apply(left, rightResult.result as BooleanOperand);
  }

  private getShortCircuitValue(left: Logical): Logical | undefined {
    switch (this.methodName) {
      case "and":
        return left === false ? false : undefined;
      case "or":
        return left === true ? true : undefined;
      case "implies":
        return left === false ? true : undefined;
      case "xor":
        return left === LogicalValue.UNKNOWN_VALUE ? left : undefined;
    }
  }

  protected calculateResult(
    callingExpr: FunctionExpr,
    evaluatedArguments: Map<string, ExpressionValue>,
  ): ExprEvalResult<ExpressionValue> {
    const left = evaluatedArguments.get(
      FuncBooleanBinary.KEY_LEFT,
    ) as BooleanOperand;
    const right = evaluatedArguments.get(
      FuncBooleanBinary.KEY_RIGHT,
    ) as BooleanOperand;
    return this.apply(left, right);
  }

  private apply(
    left: BooleanOperand,
    right: BooleanOperand,
  ): ExprEvalResult<ExpressionValue> {
    return new ExprEvalSuccessObj(left[this.methodName](right));
  }
}
