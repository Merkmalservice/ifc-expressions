import { ExpressionValue } from "../../../value/ExpressionValue.js";
import { ExprType } from "../../../type/ExprType.js";
import { TupleType } from "../../../type/TupleType.js";
import { Types } from "../../../type/Types.js";
import { TypeDisjunction } from "../../../type/TypeDisjunction.js";
import { WrongFunctionArgumentTypeException } from "../../../error/WrongFunctionArgumentTypeException.js";
import { FunctionExpr } from "../FunctionExpr.js";
import { ParserRuleContext } from "antlr4ng";
import { FuncWithMappings } from "./FuncWithMappings.js";

export class MAP extends FuncWithMappings {
  constructor() {
    super("MAP", "mappings", "input");
  }

  getReturnType(argumentTypes: Array<ExprType>): ExprType {
    const returnTypes = (argumentTypes[1] as TupleType)
      .getTypes()
      .map((t) => (t as TupleType).getTypes()[1]);
    return Types.or(...returnTypes);
  }

  checkArgumentsAndGetReturnType(
    argumentTypes: Array<[ParserRuleContext, ExprType]>,
    ctx
  ): ExprType {
    const returnType = super.checkArgumentsAndGetReturnType(argumentTypes, ctx);
    const tupleTypes = (
      (
        (argumentTypes[1][1] as TupleType)
          .toArrayType()
          .getElementType() as TypeDisjunction
      ).getTypes()[0] as TupleType
    ).getTypes();
    const inType = tupleTypes[0];
    const outType = tupleTypes[1];
    if (!argumentTypes[0][1].overlapsWith(inType)) {
      throw new WrongFunctionArgumentTypeException(
        this.name,
        this.formalArguments[0].name,
        inType,
        argumentTypes[0][1],
        0,
        argumentTypes[0][0]
      );
    }
    if (
      argumentTypes.length > 2 &&
      !argumentTypes[2][1].overlapsWith(outType)
    ) {
      throw new WrongFunctionArgumentTypeException(
        this.name,
        this.formalArguments[2].name,
        inType,
        argumentTypes[2][1],
        2,
        argumentTypes[2][0]
      );
    }
    return returnType;
  }

  protected matches(
    _callingExpr: FunctionExpr,
    key: ExpressionValue,
    input: ExpressionValue | undefined,
  ): boolean {
    return key.equals(input);
  }
}
