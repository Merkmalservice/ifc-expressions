import { ExpressionValue } from "../../../value/ExpressionValue.js";
import {
  ExprEvalError,
  ExprEvalTypeErrorObj,
} from "../../ExprEvalResult.js";
import { ExprKind } from "../../ExprKind.js";
import { BooleanValue } from "../../../value/BooleanValue.js";
import { ExprType } from "../../../type/ExprType.js";
import { TupleType } from "../../../type/TupleType.js";
import { TypeDisjunction } from "../../../type/TypeDisjunction.js";
import { WrongFunctionArgumentTypeException } from "../../../error/WrongFunctionArgumentTypeException.js";
import { Type, Types } from "../../../type/Types.js";
import { FunctionExpr } from "../FunctionExpr.js";
import { ParserRuleContext } from "antlr4ng";
import { FuncWithMappings } from "./FuncWithMappings.js";

export class CHOOSE extends FuncWithMappings {
  constructor() {
    super("CHOOSE", "cases");
  }

  checkArgumentsAndGetReturnType(
    argumentTypes: Array<[ParserRuleContext, ExprType]>,
    ctx
  ): ExprType {
    const returnType = super.checkArgumentsAndGetReturnType(argumentTypes, ctx);
    const tupleTypes = (
      (
        (argumentTypes[0][1] as TupleType)
          .toArrayType()
          .getElementType() as TypeDisjunction
      ).getTypes()[0] as TupleType
    ).getTypes();
    const inType = tupleTypes[0];
    const outType = tupleTypes[1];
    if (!Type.BOOLEAN.overlapsWith(inType)) {
      throw new WrongFunctionArgumentTypeException(
        this.name,
        this.formalArguments[0].name,
        Type.BOOLEAN,
        inType,
        0,
        argumentTypes[0][0]
      );
    }

    if (
      argumentTypes.length > 1 &&
      !argumentTypes[1][1].overlapsWith(outType)
    ) {
      throw new WrongFunctionArgumentTypeException(
        this.name,
        this.formalArguments[1].name,
        inType,
        argumentTypes[1][1],
        1,
        argumentTypes[1][0]
      );
    }
    return returnType;
  }

  getReturnType(argumentTypes: Array<ExprType>): ExprType {
    const returnTypes = (argumentTypes[0] as TupleType)
      .getTypes()
      .map((t) => (t as TupleType).getTypes()[1]);
    return Types.or(...returnTypes);
  }

  protected matches(
    callingExpr: FunctionExpr,
    condition: ExpressionValue,
    _input: ExpressionValue | undefined,
    index: number,
  ): boolean | ExprEvalError {
    if (!BooleanValue.isBooleanValueType(condition)) {
      return new ExprEvalTypeErrorObj(
        ExprKind.FUNCTION,
        `First array element at 0-based position ${index} in the mappings does not evaluate to a boolean`,
        condition,
        callingExpr.getTextSpan(),
      );
    }
    return condition.getValue() === true;
  }
}
