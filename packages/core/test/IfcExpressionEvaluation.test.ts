import {
  ExprKind,
  IfcExpression,
  isExprEvalSuccess,
  LogicalValue,
} from "../src/IfcExpression.js";
import Decimal from "decimal.js";
import { NumericValue } from "../src/value/NumericValue.js";
import { StringValue } from "../src/value/StringValue.js";
import { BooleanValue } from "../src/value/BooleanValue.js";
import {
  ExprEvalFunctionEvaluationObjectNotFoundErrorObj,
  ExprEvalMissingRequiredFunctionArgumentErrorObj,
  ExprEvalSpuriousFunctionArgumentErrorObj,
  ExprEvalStatus,
  ExprEvalSuccess,
  ExprEvalSuccessObj,
} from "../src/expression/ExprEvalResult.js";

import { ctxSimple } from "./SimpleIfcExpressionContext.js";
import { NumericLiteralExpr } from "../src/expression/numeric/NumericLiteralExpr.js";
import { PlusExpr } from "../src/expression/numeric/PlusExpr.js";
import { E } from "../src/E.js";
import { TextSpan } from "../src/util/TextSpan.js";
import { IF } from "../src/expression/function/impl/IF.js";
import { IfcTimeStampValue } from "../src/value/IfcTimeStampValue.js";
import { IfcDateValue } from "../src/value/IfcDateValue.js";
import { IfcDateTimeValue } from "../src/value/IfcDateTimeValue.js";
import { IfcDurationValue } from "../src/value/IfcDurationValue.js";
import { IfcTimeValue } from "../src/value/IfcTimeValue.js";

describe.each([
  ["!UNKNOWN", LogicalValue.UNKNOWN_VALUE],
  ["1", new Decimal("1")],
  [new NumericLiteralExpr(1).toExprString(), new Decimal(1)],
  ["1.5", new Decimal("1.5")],
  [new NumericLiteralExpr(1.5).toExprString(), new Decimal(1.5)],
  ["1+1", new Decimal("2")],
  [
    new PlusExpr(
      new NumericLiteralExpr(1),
      new NumericLiteralExpr(1)
    ).toExprString(),
    new Decimal(2),
  ],
  ["2*3", new Decimal("6")],
  ["6/2", new Decimal("3")],
  ["6-2", new Decimal("4")],
  ["1/5", new Decimal("0.2")],
  ["2*2+1", new Decimal("5")],
  ["1+2*2", new Decimal("5")],
  ["(1+2)*2", new Decimal("6")],
  ["(1+(2)*2)", new Decimal("5")],
  ["[1,2,3]", [new NumericValue(1), new NumericValue(2), new NumericValue(3)]],
  ["ROUND(1.1,0)", new Decimal("1")],
  ["ROUND(0.5,0)", new Decimal("1")],
  ["ROUND(-0.5,0)", new Decimal("-1")],
  ["ROUND(-0.5,1)", new Decimal("-0.5")],
  ["ROUND(-0.15,1)", new Decimal("-0.2")],
  ["ROUND(-0.15,0)", new Decimal("-0")],
  ["ROUND(1.1,1)", new Decimal("1.1")],
  ["ROUND(1.11,1)", new Decimal("1.1")],
  ["ROUND(1.149,1)", new Decimal("1.1")],
  ["ROUND(1.15,1)", new Decimal("1.2")],
  ['MAP("rot", [["rot", "red"],["grün","green"],["blau", "blue"]])', "red"],
  ['MAP("grün", [["rot", "red"],["grün","green"],["blau", "blue"]])', "green"],
  ['MAP("blau", [["rot", "red"],["grün","green"],["blau", "blue"]])', "blue"],
  ["MAP(1, [[1,10],[2,20],[3,30]])", new Decimal(10)],
  [
    'MAP("blau", [["rot", "red"],["grün","g"+"r"+"ee"+"n"],["blau", "bl"+"ue"]])',
    "blue",
  ],
  [
    'MAP("yellow", [["rot", "red"],["grün","green"],["blau", "blue"]], "not found")',
    "not found",
  ],
  [
    E.fun(
      "MAP",
      E.string("rot"),
      E.array(
        E.array(E.string("rot"), E.string("red")),
        E.array(E.string("grün"), E.string("green")),
        E.array(E.string("blau"), E.string("blue"))
      ),
      E.string("[not mapped]")
    ).toExprString(),
    "red",
  ],
  ["TRUE && TRUE", true],
  ["TRUE && false", false],
  ["false && TRUE", false],
  ["FALSE || TRUE", true],
  ["false || false", false],
  ["false >< false", false],
  ["true >< true", false],
  ["false >< true", true],
  ["true >< false", true],
  ["TRUE && FALSE", false],
  ["(TRUE||FALSE) && TRUE", true],
  ["TRUE && FALSE >< FALSE", false],
  ["TRUE.and(FALSE)", false],
  ["false.not()", true],

  ["NOT(TRUE)", false],
  ["NOT(FALSE)", true],
  ["AND(TRUE, TRUE)", true],
  ["AND(TRUE, FALSE)", false],
  ["AND(FALSE, TRUE)", false],
  ["AND(FALSE, FALSE)", false],
  ["OR(TRUE, TRUE)", true],
  ["OR(TRUE, FALSE)", true],
  ["OR(FALSE, TRUE)", true],
  ["OR(FALSE, FALSE)", false],
  ["XOR(TRUE, TRUE)", false],
  ["XOR(TRUE, FALSE)", true],
  ["XOR(FALSE, TRUE)", true],
  ["XOR(FALSE, FALSE)", false],
  ["IMPLIES(TRUE, TRUE)", true],
  ["IMPLIES(TRUE, FALSE)", false],
  ["IMPLIES(FALSE, TRUE)", true],
  ["IMPLIES(FALSE, FALSE)", true],

  ["NOT(UNKNOWN)", LogicalValue.UNKNOWN_VALUE],
  ["AND(UNKNOWN, TRUE)", LogicalValue.UNKNOWN_VALUE],
  ["AND(UNKNOWN, FALSE)", false],
  ["AND(TRUE, UNKNOWN)", LogicalValue.UNKNOWN_VALUE],
  ["AND(FALSE, UNKNOWN)", false],
  ["OR(UNKNOWN, TRUE)", true],
  ["OR(UNKNOWN, FALSE)", LogicalValue.UNKNOWN_VALUE],
  ["OR(TRUE, UNKNOWN)", true],
  ["OR(FALSE, UNKNOWN)", LogicalValue.UNKNOWN_VALUE],
  ["XOR(UNKNOWN, TRUE)", LogicalValue.UNKNOWN_VALUE],
  ["XOR(UNKNOWN, FALSE)", LogicalValue.UNKNOWN_VALUE],
  ["XOR(TRUE, UNKNOWN)", LogicalValue.UNKNOWN_VALUE],
  ["XOR(FALSE, UNKNOWN)", LogicalValue.UNKNOWN_VALUE],
  ["IMPLIES(UNKNOWN, TRUE)", true],
  ["IMPLIES(UNKNOWN, FALSE)", LogicalValue.UNKNOWN_VALUE],
  ["IMPLIES(TRUE, UNKNOWN)", LogicalValue.UNKNOWN_VALUE],
  ["IMPLIES(FALSE, UNKNOWN)", true],

  ["!TRUE", false],
  ["!FALSE", true],
  ["TRUE && TRUE", true],
  ["TRUE && FALSE", false],
  ["TRUE && UNKNOWN", LogicalValue.UNKNOWN_VALUE],
  ["FALSE && TRUE", false],
  ["FALSE && FALSE", false],
  ["FALSE && UNKNOWN", false],
  ["UNKNOWN && TRUE", LogicalValue.UNKNOWN_VALUE],
  ["UNKNOWN && FALSE", false],
  ["UNKNOWN && UNKNOWN", LogicalValue.UNKNOWN_VALUE],

  ["TRUE || TRUE", true],
  ["TRUE || FALSE", true],
  ["TRUE || UNKNOWN", true],
  ["FALSE || TRUE", true],
  ["FALSE || FALSE", false],
  ["FALSE || UNKNOWN", LogicalValue.UNKNOWN_VALUE],
  ["UNKNOWN || TRUE", true],
  ["UNKNOWN || FALSE", LogicalValue.UNKNOWN_VALUE],
  ["UNKNOWN || UNKNOWN", LogicalValue.UNKNOWN_VALUE],

  ["TRUE >< TRUE", false],
  ["TRUE >< FALSE", true],
  ["TRUE >< UNKNOWN", LogicalValue.UNKNOWN_VALUE],
  ["FALSE >< TRUE", true],
  ["FALSE >< FALSE", false],
  ["FALSE >< UNKNOWN", LogicalValue.UNKNOWN_VALUE],
  ["UNKNOWN >< TRUE", LogicalValue.UNKNOWN_VALUE],
  ["UNKNOWN >< FALSE", LogicalValue.UNKNOWN_VALUE],
  ["UNKNOWN >< UNKNOWN", LogicalValue.UNKNOWN_VALUE],

  ["CHOOSE([[TRUE,1],[FALSE,2]],0)", new Decimal(1)],
  ["CHOOSE([[TRUE,1],[TRUE,2]],0)", new Decimal(1)],
  ["CHOOSE([[FALSE,1],[TRUE,2]],0)", new Decimal(2)],
  ["CHOOSE([[FALSE,1],[FALSE,2]],0)", new Decimal(0)],

  ["CONTAINS('ABC', 'AB')", true],
  ["CONTAINS('ABC', 'AB*')", true],
  ["CONTAINS('ABC', 'B')", true],
  ["CONTAINS('ABC', '')", false],
  ["CONTAINS('ABC', ' ')", false],
  ["CONTAINS('ABC', '*')", true],

  ["MATCHES('ABC', 'AB')", false],
  ["MATCHES('ABC', 'AB*')", true],
  ["MATCHES('ABC', 'B')", false],
  ["MATCHES('ABC', '')", false],
  ["MATCHES('ABC', ' ')", false],
  ["MATCHES('ABC', '*')", true],

  ["REGEXCONTAINS('ABC', 'AB*')", true],
  ["REGEXCONTAINS('ABC', 'AB?')", true],
  ["REGEXCONTAINS('ABC', 'A(?!B)')", false],
  ["REGEXCONTAINS('ABC', '[ABCDEFG]')", true],

  ["REGEXMATCHES('ABC', 'AB*')", false],
  ["REGEXMATCHES('ABC', 'AB?')", false],
  ["REGEXMATCHES('ABC', 'A(?!B)')", false],
  ["REGEXMATCHES('ABC', '[ABCDEFG]')", false],
  ["REGEXMATCHES('ABC', 'AB.*')", true],
  ["REGEXMATCHES('ABC', 'ABCD?')", true],
  ["REGEXMATCHES('ABC', 'A(?!X)BC')", true],
  ["REGEXMATCHES('ABC', '[ABCDEFG]+')", true],
  ["1>2", false],
  ["2>2", false],
  ["3>2", true],
  ["'aaa'>'bbb'", false],
  ["'aaa'>'aaa'", false],
  ["'bbb'>'aaa'", true],
  ["TRUE > FALSE", true],
  ["TRUE > TRUE", false],
  ["FALSE > TRUE", false],
  ["1>=2", false],
  ["2>=2", true],
  ["3>=2", true],
  ["'aaa'>='bbb'", false],
  ["'aaa'>='aaa'", true],
  ["'bbb'>='aaa'", true],
  ["TRUE >= FALSE", true],
  ["TRUE >= TRUE", true],
  ["FALSE >= TRUE", false],
  ["1<2", true],
  ["2<2", false],
  ["3<2", false],
  ["'aaa'<'bbb'", true],
  ["'aaa'<'aaa'", false],
  ["'bbb'<'aaa'", false],
  ["TRUE < FALSE", false],
  ["TRUE < TRUE", false],
  ["FALSE < TRUE", true],
  ["1<=2", true],
  ["2<=2", true],
  ["3<=2", false],
  ["'aaa'<='bbb'", true],
  ["'aaa'<='aaa'", true],
  ["'bbb'<='aaa'", false],
  ["TRUE <= FALSE", false],
  ["TRUE <= TRUE", true],
  ["FALSE <= TRUE", true],
  ["1==2", false],
  ["2==2", true],
  ["3==2", false],
  ["'aaa'=='bbb'", false],
  ["'aaa'=='aaa'", true],
  ["'bbb'=='aaa'", false],
  ["TRUE == FALSE", false],
  ["TRUE == TRUE", true],
  ["FALSE == TRUE", false],
  ["FALSE.equals(FALSE)", true],
  ["equals(FALSE, FALSE)", true],
  ["equals(TRUE, TRUE)", true],
  ["equals(FALSE, 'FALSE')", false],
  ["FALSE.equals(TRUE)", false],
  ["NOT(false.equals(true))", true],
  ["1.greaterThan(2)", false],
  ["greaterThan(2,1)", true],
  ["'1'.greaterThan('2')", false],
  ["greaterThan('2','1')", true],
  ["TRUE.greaterTHAN(FALSE)", true],
  ["FALSE.greaterTHAN(true)", false],
  ["greaterThanOrEqual(1,1)", true],
  ["greaterThanOrEqual(1,2)", false],
  ["greaterThanOrEqual(2,1)", true],
  ["greaterThanOrEqual('1','1')", true],
  ["greaterThanOrEqual('1','2')", false],
  ["greaterThanOrEqual('2','1')", true],
  ["greaterThanOrEqual(TRUE,FALSE)", true],
  ["greaterThanOrEqual(FALSE,TRUE)", false],
  ["greaterThanOrEqual(TRUE,TRUE)", true],
  ["1.lessThan(2)", true],
  ["lessThan(2,1)", false],
  ["'1'.lessThan('2')", true],
  ["lessThan('2','1')", false],
  ["TRUE.lessTHAN(FALSE)", false],
  ["FALSE.lessTHAN(true)", true],
  ["lessThanOrEqual(1,1)", true],
  ["lessThanOrEqual(1,2)", true],
  ["lessThanOrEqual(2,1)", false],
  ["lessThanOrEqual('1','1')", true],
  ["lessThanOrEqual('1','2')", true],
  ["lessThanOrEqual('2','1')", false],
  ["lessThanOrEqual(TRUE,FALSE)", false],
  ["lessThanOrEqual(FALSE,TRUE)", true],
  ["lessThanOrEqual(TRUE,TRUE)", true],
  ["'BETON'.regexReplace('ON', 'E')", "BETE"],
  ["'BETON'.replace('ON', 'E')", "BETE"],
  ["'BETON'.regexReplace('BET(?!T)', 'GAST')", "GASTON"],
  ["'BETON'.replace('B*O', 'KRA')", "KRAN"],
  ["IF(TRUE,1,2)", new Decimal(1)],
  ["IF(FALSE,1,'a')", "a"],
  ["IF(TRUE,FALSE,'a')", false],
  ["IF(UNKNOWN, 1, 2, 3)", new Decimal(3)],
  ["REGEXREPLACE('C25/30','[C/]','')", "2530"],
  ["REGEXREPLACE('C25/30','[c/]','')", "2530"], //default: case insensitive
  ["REGEXREPLACE('C25\n/30','\\d+','')", "C\n/"], //default: multiline
  ["REGEXREPLACE('C25/30','\\d+','')", "C/"], //default: global
  ["REGEXREPLACE('C25/30','\\d+','','i')", "C/30"], //not global
  ["REGEXREPLACE('C25\n/30','\\d+$','','g')", "C25\n/"],
  ["TOSTRING(2)", "2"],
  ["TONUMERIC('2')", new Decimal(2)],
  ["TONUMERIC('2.5')", new Decimal(2.5)],
  ["TONUMERIC(true)", new Decimal(1)],
  ["TONUMERIC(false)", new Decimal(0)],
  ["TOBOOLEAN(1)", true],
  ["TOBOOLEAN(0)", false],
  ["TOBOOLEAN('true')", true],
  ["TOBOOLEAN('TRUE')", true],
  ["TOBOOLEAN('false')", false],
  ["TOBOOLEAN('FALSE')", false],
  ["TOBOOLEAN('0')", false],
  ["TOBOOLEAN('1')", true],
  ["TONUMBER(1)", new Decimal(1)],
  ["TONUMERIC(1)", new Decimal(1)],
  ["TOBOOLEAN(true)", true],
  ["TOBOOLEAN(false)", false],
  ["TOIFCDATE('1959-01-07')", new IfcDateValue("1959-01-07")],
  ["TOIFCDATE('2024-10-02-0200')", new IfcDateValue("2024-10-02-0200")],
  ["TOIFCDATE('1959-01-07') > TOIFCDATE('1959-01-07+01:00')", true],
  ["TOIFCDATE('1959-01-07') < TOIFCDATE('1959-01-07-01:00')", true],
  ["TOIFCDATE('1959-01-07') == TOIFCDATE('1959-01-07-01:00')", false],
  ["TOIFCDATE('1959-01-07-01:00') == TOIFCDATE('1959-01-07-01:00')", true],
  ["TOIFCDATE('1959-01-07') >= TOIFCDATE('1959-01-07+01:00')", true],
  ["TOIFCDATE('1959-01-07') <= TOIFCDATE('1959-01-07-01:00')", true],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00')",
    new IfcDateTimeValue("1959-01-07T17:21:00"),
  ],
  [
    "TOIFCDATETIME('2024-10-02T17:21:00-0200')",
    new IfcDateTimeValue("2024-10-02T17:21:00-0200"),
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00') > TOIFCDATETIME('1959-01-07T17:21:00+01:00')",
    true,
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00') < TOIFCDATETIME('1959-01-07T17:21:01')",
    true,
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00.01') < TOIFCDATETIME('1959-01-07T17:21:00.5')",
    true,
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00') >= TOIFCDATETIME('1959-01-07T17:20:00')",
    true,
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00') <= TOIFCDATETIME('1959-01-07T17:21:00-0100')",
    true,
  ],
  [
    "TOIFCDURATION('P1Y2M3W4DT5H6M7.0000000001S') < TOIFCDURATION('P1Y2M3W4DT5H6M7.0000000002S') ",
    true,
  ],
  [
    "TOIFCDURATION('P1Y2M3W4DT5H6M7.000000000000001S') == TOIFCDURATION('P1Y2M3W4DT5H6M7.000000000000002S') ",
    true,
  ], // Decimal.js default precision exceeded
  ["TOIFCDURATION('P12M') == TOIFCDURATION('P1Y') ", true],
  ["TOIFCDURATION('PT1M') == TOIFCDURATION('PT60S') ", true],
  ["TOIFCDURATION('PT1H') == TOIFCDURATION('PT60M') ", true],
  ["TOIFCDURATION('P1D') == TOIFCDURATION('PT24H') ", true],
  ["TOIFCDURATION('P1W') == TOIFCDURATION('P7D')", true],
  ["TOIFCDURATION('P1M') > TOIFCDURATION('P30D') ", true],
  ["TOIFCDURATION('P1M') < TOIFCDURATION('P31D') ", true],
  ["TOIFCDURATION('P1M') > TOIFCDURATION('P4W') ", true],
  ["TOIFCDURATION('P1M') < TOIFCDURATION('P5W') ", true],
  ["TOIFCDURATION('P1Y') > TOIFCDURATION('P52W') ", true],
  ["TOIFCDURATION('P1Y')", new IfcDurationValue("P1Y")],
  ["TOIFCDURATION('P1YT1S')", new IfcDurationValue("P1YT1S")],
  [
    "TOIFCDURATION('P1Y2M3W4DT5H6M7.0001S')",
    new IfcDurationValue("P1Y2M3W4DT5H6M7.0001S"),
  ],
  ["'P1Y1M'.toIfcDuration() > 'P12M'.toIfcDuration()", true],
  ["TOIFCTIMESTAMP(0)", new IfcTimeStampValue(0)],
  ["0.toIfcTimeStamp()", new IfcTimeStampValue(0)],
  ["TOIFCTIMESTAMP(1727959984) > TOIFCTIMESTAMP(1727959983)", true],
  ["TOIFCTIMESTAMP(1727959984) == TOIFCTIMESTAMP(1727959984)", true],
  [
    "TOIFCTIMESTAMP(1727959984) < TOIFCTIMESTAMP(TONUMERIC('1727959985'))",
    true,
  ],
  ["TOIFCTIME('17:21:00')", new IfcTimeValue("17:21:00")],
  ["TOIFCTIME('17:21:00-0200')", new IfcTimeValue("17:21:00-0200")],
  ["TOIFCTIME('17:21:00') > TOIFCTIME('17:21:00+01:00')", true],
  ["TOIFCTIME('17:21:00') < TOIFCTIME('17:21:01')", true],
  ["TOIFCTIME('17:21:00') == TOIFCTIME('17:21:00Z')", true],
  ["TOIFCTIME('17:21:00.01') < TOIFCTIME('17:21:00.5')", true],
  ["TOIFCTIME('17:21:00') >= TOIFCTIME('17:20:00')", true],
  ["TOIFCTIME('17:21:00') <= TOIFCTIME('17:21:00-0100')", true],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00+0100').toIfcDate()",
    new IfcDateValue("1959-01-07+01:00"),
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00Z').toIfcTimeStamp().toIfcDateTime()",
    new IfcDateTimeValue("1959-01-07T17:21:00Z"),
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00+0100').toIfcTimeStamp().toIfcDateTime() == TOIFCDATETIME('1959-01-07T16:21:00Z')",
    true,
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00+0100').toIfcTimeStamp().toIfcDateTime() == TOIFCDATETIME('1959-01-07T16:21:00Z')",
    true,
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00+0100').toIfcTime()",
    new IfcTimeValue("17:21:00+01:00"),
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00+0100').addDuration(toIfcDuration('P1M'))",
    new IfcDateTimeValue("1959-02-07T17:21:00+0100"),
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00+0100').addDuration('P20Y')",
    new IfcDateTimeValue("1979-01-07T17:21:00+0100"),
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00+0100').addDuration('P20.5Y')",
    new IfcDateTimeValue("1979-07-09T08:21:00+01:00"),
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00+0100').addDuration('P1M')",
    new IfcDateTimeValue("1959-02-07T17:21:00+0100"),
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00+0100').addDuration('P1.5M')",
    new IfcDateTimeValue("1959-02-22T22:36:00+01:00"),
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00+0100').addDuration('P1W')",
    new IfcDateTimeValue("1959-01-14T17:21:00+0100"),
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00+0100').addDuration('P1.5W')",
    new IfcDateTimeValue("1959-01-18T05:21:00+0100"),
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00+0100').addDuration('P1D')",
    new IfcDateTimeValue("1959-01-08T17:21:00+0100"),
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00+0100').addDuration('P1.5D')",
    new IfcDateTimeValue("1959-01-09T05:21:00+0100"),
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00+0100').addDuration('PT1H')",
    new IfcDateTimeValue("1959-01-07T18:21:00+0100"),
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00+0100').addDuration('PT1.5H')",
    new IfcDateTimeValue("1959-01-07T18:51:00+0100"),
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00+0100').addDuration('PT1M')",
    new IfcDateTimeValue("1959-01-07T17:22:00+0100"),
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00+0100').addDuration('PT100.5M')",
    new IfcDateTimeValue("1959-01-07T19:01:30+0100"),
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00+0100').addDuration('PT1.5S')",
    new IfcDateTimeValue("1959-01-07T17:21:01.5+0100"),
  ],
  [
    "TOIFCDATETIME('1959-01-07T17:21:00+0100').toIfcTimeStamp().addDuration('PT1.5S')",
    new IfcDateTimeValue("1959-01-07T17:21:01.5+0100").toIfcTimeStampValue(),
  ],
  ["'_%&.;()[]'.toUpperCase()", "_%&.;()[]"],
  ["'_%&.;()[]'.toLowerCase()", "_%&.;()[]"],
  ["'äöüß'.toUpperCase()", "ÄÖÜSS"],
  ["'ÄÖÜSS'.toLowerCase()", "äöüss"],
  ["'the quick brown fox'.substring(4,9)", "quick"],
  ["'the quick brown fox'.substring(10)", "brown fox"],
  ["'the quick brown fox'.substring(100,200)", ""],
  [
    "'the quick brown fox'.split(' ')",
    [
      StringValue.of("the"),
      StringValue.of("quick"),
      StringValue.of("brown"),
      StringValue.of("fox"),
    ],
  ],
  [
    "'the quick brown fox'.split(' ',3)",
    [StringValue.of("the"), StringValue.of("quick"), StringValue.of("brown")],
  ],
  ["[1,2,3].at(0)", new Decimal(1)],
  ["[1,2,3].at(2)", new Decimal(3)],
  ["'the quick brown fox'.split(' ').at(3)", "fox"],
])("ifcExpression (no context)", (input: string, expectedResult: any) => {
  it(`evaluate("${input}") = ${expectedResult}`, () => {
    const actualResult = IfcExpression.evaluate(input);
    if (!isExprEvalSuccess(actualResult)) {
      throw new Error(
        `Expected success result but got: ${JSON.stringify(actualResult)}`
      );
    }
    expect(
      (actualResult as ExprEvalSuccess<any>).result.getValue()
    ).toStrictEqual(expectedResult);
  });
});

describe.each([
  [
    1,
    "$property.value()",
    new ExprEvalSuccessObj(NumericValue.of(120)),
    ctxSimple,
  ],
  [
    2,
    "VALUE($property)",
    new ExprEvalSuccessObj(NumericValue.of(120)),
    ctxSimple,
  ],
  [
    3,
    "$property.value() / 12",
    new ExprEvalSuccessObj(NumericValue.of(10)),
    ctxSimple,
  ],
  [
    4,
    "value($property) / 12",
    new ExprEvalSuccessObj(NumericValue.of(10)),
    ctxSimple,
  ],
  [
    5,
    "$property.name()",
    new ExprEvalSuccessObj(StringValue.of("Bewehrungsgrad")),
    ctxSimple,
  ],
  [
    6,
    "NAME($property)",
    new ExprEvalSuccessObj(StringValue.of("Bewehrungsgrad")),
    ctxSimple,
  ],
  [
    7,
    "$element.name()",
    new ExprEvalSuccessObj(
      StringValue.of("Geschossdecke:DE_STB - 20,0 cm:2309081")
    ),
    ctxSimple,
  ],
  [
    8,
    "name($element)",
    new ExprEvalSuccessObj(
      StringValue.of("Geschossdecke:DE_STB - 20,0 cm:2309081")
    ),
    ctxSimple,
  ],
  [
    9,
    "$element.property('Bewehrungsgrad').value()",
    new ExprEvalSuccessObj(NumericValue.of(120)),
    ctxSimple,
  ],
  [
    10,
    "VALUE(PROPERTY($element, 'Bewehrungsgrad'))",
    new ExprEvalSuccessObj(NumericValue.of(120)),
    ctxSimple,
  ],
  [
    11,
    "$element.property('Bewehrungsgrad').name()",
    new ExprEvalSuccessObj(StringValue.of("Bewehrungsgrad")),
    ctxSimple,
  ],
  [
    12,
    "Name($element.property('Bewehrungsgrad'))",
    new ExprEvalSuccessObj(StringValue.of("Bewehrungsgrad")),
    ctxSimple,
  ],
  [
    13,
    '$element.property("Bewehrungsgrad").name() + " " + $property.value().toString()',
    new ExprEvalSuccessObj(StringValue.of("Bewehrungsgrad 120")),
    ctxSimple,
  ],
  [
    14,
    '$property.propertySet().name() + ": " + $element.property("Bewehrungsgrad").name() + " " + $property.value().toString()',
    new ExprEvalSuccessObj(StringValue.of("PSet_Betonbau: Bewehrungsgrad 120")),
    ctxSimple,
  ],
  [
    15,
    "$element.property('Sichtbeton').value()",
    new ExprEvalSuccessObj(BooleanValue.of(true)),
    ctxSimple,
  ],
  [
    16,
    "$element.ifcClass()",
    new ExprEvalSuccessObj(StringValue.of("IfcSlab")),
    ctxSimple,
  ],
  [
    17,
    "$element.property('dontFindThisProperty').value()",
    new ExprEvalFunctionEvaluationObjectNotFoundErrorObj(
      ExprKind.FUNCTION,
      ExprEvalStatus.IFC_PROPERTY_NOT_FOUND,
      "No ifc property found with name 'dontFindThisProperty'",
      "PROPERTY",
      "dontFindThisProperty",
      TextSpan.of(1, 10, 1, 41)
    ),
    ctxSimple,
  ],
  [
    18,
    "$element.propertySet('PSet_Betonbau').property('dontFindThisProperty').value()",
    new ExprEvalFunctionEvaluationObjectNotFoundErrorObj(
      ExprKind.FUNCTION,
      ExprEvalStatus.IFC_PROPERTY_NOT_FOUND,
      "No ifc property found with name 'dontFindThisProperty'",
      "PROPERTY",
      "dontFindThisProperty",
      TextSpan.of(1, 39, 1, 70)
    ),
    ctxSimple,
  ],
  [
    19,
    "$property.propertySet().name()",
    new ExprEvalSuccessObj(new StringValue("PSet_Betonbau")),
    ctxSimple,
  ],
  [
    20,
    "$property.propertySet().property('dontFindThisProperty').value()",
    new ExprEvalFunctionEvaluationObjectNotFoundErrorObj(
      ExprKind.FUNCTION,
      ExprEvalStatus.IFC_PROPERTY_NOT_FOUND,
      "No ifc property found with name 'dontFindThisProperty'",
      "PROPERTY",
      "dontFindThisProperty",
      TextSpan.of(1, 25, 1, 56)
    ),
    ctxSimple,
  ],
  [
    21,
    "$element.propertySet('dontFindThisPropertySet').property('dontFindThisProperty').value()",
    new ExprEvalFunctionEvaluationObjectNotFoundErrorObj(
      ExprKind.FUNCTION,
      ExprEvalStatus.IFC_PROPERTY_SET_NOT_FOUND,
      "No ifc property set found with name 'dontFindThisPropertySet'",
      "PROPERTYSET",
      "dontFindThisPropertySet",
      TextSpan.of(1, 10, 1, 47)
    ),
    ctxSimple,
  ],
  [
    22,
    "$element.propertySet('PSet_Betonbau').property('Bewehrungsgrad').value()",
    new ExprEvalSuccessObj(NumericValue.of(120)),
    ctxSimple,
  ],
  [
    23,
    "$element.type().name()",
    new ExprEvalSuccessObj(StringValue.of("Geschoßdecke")),
    ctxSimple,
  ],
  [
    24,
    "$element.type().propertySet('PSet_Betonbau').property('Bewehrungsgrad').name()",
    new ExprEvalSuccessObj(StringValue.of("Bewehrungsgrad")),
    ctxSimple,
  ],
  [
    25,
    "$element.type().propertySet('dontFindThisPropertySet').property('Bewehrungsgrad').name()",
    new ExprEvalFunctionEvaluationObjectNotFoundErrorObj(
      ExprKind.FUNCTION,
      ExprEvalStatus.IFC_PROPERTY_SET_NOT_FOUND,
      "No ifc property set found with name 'dontFindThisPropertySet'",
      "PROPERTYSET",
      "dontFindThisPropertySet",
      TextSpan.of(1, 17, 1, 54)
    ),
    ctxSimple,
  ],
  [
    26,
    "CHOOSE([[$element.property('Betonguete').value().CONTAINS('C20'), 'C20'],[$element.property('Betonguete').value().CONTAINS('C25'),'C25']],'C??')",
    new ExprEvalSuccessObj(StringValue.of("C25")),
    ctxSimple,
  ],
  [
    27,
    "EXISTS($property.propertySet().property('dontFindThisProperty'))",
    new ExprEvalSuccessObj(BooleanValue.of(false)),
    ctxSimple,
  ],
  [
    28,
    "EXISTS($property.propertySet().property('Betonguete'))",
    new ExprEvalSuccessObj(BooleanValue.of(true)),
    ctxSimple,
  ],
  [
    29,
    "EXISTS($element.propertySet('PSet_Betonbau'))",
    new ExprEvalSuccessObj(BooleanValue.of(true)),
    ctxSimple,
  ],
  [
    30,
    "EXISTS($element.propertySet('dontFindThisPropertySet'))",
    new ExprEvalSuccessObj(BooleanValue.of(false)),
    ctxSimple,
  ],
  [
    31,
    "'the value is ' + $property.value().toString()",
    new ExprEvalSuccessObj(StringValue.of("the value is 120")),
    ctxSimple,
  ],
  [
    32,
    "$property.value() + $element.property('Bewehrungsgrad').value() * 1000 + $element.property('Bewehrungsgrad').value() * 1000",
    new ExprEvalSuccessObj(NumericValue.of(240120)),
    ctxSimple,
  ],
  [
    33,
    "IF($property.value() > 100, 'large', 'small')",
    new ExprEvalSuccessObj(StringValue.of("large")),
    ctxSimple,
  ],
  [
    34,
    "IF($element.property('Sichtbeton').value(), 'Sichtbeton', 'Kein Sichtbeton')",
    new ExprEvalSuccessObj(StringValue.of("Sichtbeton")),
    ctxSimple,
  ],
  [
    35,
    "IF($element.property('Sichtbeton').value(), 'Sichtbeton', 'Kein Sichtbeton', 'Unbekannt')",
    new ExprEvalSpuriousFunctionArgumentErrorObj(
      "Argument unknownValue is not allowed if the argument condition is of type boolean (i.e., can only be true or false)",
      "IF",
      "unknownValue",
      3,
      TextSpan.of(1, 1, 1, 89)
    ),
    ctxSimple,
  ],
  [
    36,
    "IF($element.property('BelastungstestBestanden').value(), 'bestanden', 'nicht bestanden')",
    new ExprEvalMissingRequiredFunctionArgumentErrorObj(
      ExprKind.FUNCTION_ARGUMENTS,
      "Argument unknownValue is required if the argument condition is of type logical (i.e., can be true, false or unknown)",
      "IF",
      "unknownValue",
      3,
      TextSpan.of(1, 1, 1, 88)
    ),
    ctxSimple,
  ],
  [
    37,
    "IF($element.property('BelastungstestBestanden').value(), 'bestanden', 'nicht bestanden', 'Unbekannt')",
    new ExprEvalSuccessObj(StringValue.of("bestanden")),
    ctxSimple,
  ],
  [
    38,
    "IF($element.type().property('BelastungstestBestanden').value(), 'bestanden', 'nicht bestanden', 'Unbekannt')",
    new ExprEvalSuccessObj(StringValue.of("Unbekannt")),
    ctxSimple,
  ],
  [
    39,
    "IF($element.type().property('WärmeleitfähigkeitstestBestanden').value(), 'bestanden', 'nicht bestanden')",
    new ExprEvalFunctionEvaluationObjectNotFoundErrorObj(
      ExprKind.FUNCTION,
      ExprEvalStatus.IFC_PROPERTY_NOT_FOUND,
      "No ifc property found with name 'WärmeleitfähigkeitstestBestanden'",
      "PROPERTY",
      "WärmeleitfähigkeitstestBestanden",
      TextSpan.of(1, 20, 1, 63)
    ),
    ctxSimple,
  ],
  [
    40,
    "IF($element.type().property('WärmeleitfähigkeitstestBestanden').value().toLogical(), 'bestanden', 'nicht bestanden', 'Unbekannt')",
    new ExprEvalSuccessObj(StringValue.of("Unbekannt")),
    ctxSimple,
  ],
  [
    41,
    "IF($element.type().property('WärmeleitfähigkeitstestBestanden').value().notFoundAsUnknown(), 'bestanden', 'nicht bestanden', 'Unbekannt')",
    new ExprEvalSuccessObj(StringValue.of("Unbekannt")),
    ctxSimple,
  ],
  [
    42,
    "$property.name().toLowerCase()",
    new ExprEvalSuccessObj(StringValue.of("bewehrungsgrad")),
    ctxSimple,
  ],
  [
    43,
    "$property.name().toUpperCase()",
    new ExprEvalSuccessObj(StringValue.of("BEWEHRUNGSGRAD")),
    ctxSimple,
  ],
  /*[
    34,
    "$property.value() + $element.property('zirka Pi').value() * 1000 + $element.property('Tordifferenz').value() * 1000",
    new ExprEvalSuccessObj(new NumericValue(240120)),
    ctxSimple,
  ],*/
])(
  "ifcExpression (with 'simple' context)",
  (testCase: number | string, input: string, result: any, context: any) => {
    it(`case ${testCase}: evaluate("${input}", ctx) = ${result}`, () => {
      const actualResult = IfcExpression.evaluate(input, context);
      expect(actualResult).toStrictEqual(result);
      //if (isExprEvalError(actualResult)){
      //  expect(IfcExpression.formatError(input, actualResult)).toBe("somethingelse");
      //}
    });
  }
);

describe("ifcExpression", () => {
  it(".evaluate() does not throw", () => {
    expect(() => IfcExpression.evaluate("1+")).not.toThrow();
  });
  it(".parse() does not throw ", () => {
    expect(() => IfcExpression.parse("1+")).not.toThrow();
  });

  it("short-circuits a false left operand of &&", () => {
    const result = IfcExpression.evaluate(
      "FALSE && $element.property('missing').value() == 1",
      ctxSimple
    );

    expect(result).toStrictEqual(new ExprEvalSuccessObj(BooleanValue.false()));
  });

  it("short-circuits a true left operand of ||", () => {
    const result = IfcExpression.evaluate(
      "TRUE || $element.property('missing').value() == 1",
      ctxSimple
    );

    expect(result).toStrictEqual(new ExprEvalSuccessObj(BooleanValue.true()));
  });

  it("gives && higher precedence than ||", () => {
    const result = IfcExpression.evaluate("TRUE || FALSE && FALSE", ctxSimple);

    expect(result).toStrictEqual(new ExprEvalSuccessObj(BooleanValue.true()));
  });

  it("gives XOR higher precedence than ||", () => {
    const result = IfcExpression.evaluate("TRUE || FALSE >< TRUE", ctxSimple);

    expect(result).toStrictEqual(new ExprEvalSuccessObj(BooleanValue.true()));
  });

  it("short-circuits a guarded fallback after a true OR branch", () => {
    const result = IfcExpression.evaluate(
      "TRUE || EXISTS($element.propertySet('missing')) && $element.propertySet('missing').property('missing').value() == 1",
      ctxSimple
    );

    expect(result).toStrictEqual(new ExprEvalSuccessObj(BooleanValue.true()));
  });
});

describe("IF evaluation", () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    'if(false, toNumber("abc"), "ok")',
    'if(true, "ok", toNumber("abc"))',
    'false.if(toNumber("abc"), "ok")',
    'if(toLogical(true), "ok", toNumber("abc"), toNumber("abc"))',
    'if(toLogical(false), toNumber("abc"), "ok", toNumber("abc"))',
    'if(UNKNOWN, toNumber("abc"), toNumber("abc"), "ok")',
    'if(false, toNumber("abc"), if(true, "ok", toNumber("abc")))',
  ])("does not evaluate unused branches of %s", (input) => {
    expect(IfcExpression.evaluate(input, ctxSimple)).toStrictEqual(
      new ExprEvalSuccessObj(StringValue.of("ok"))
    );
  });

  it.each([
    [true, false, 0],
    [false, false, 1],
    [true, true, 0],
    [false, true, 1],
    [LogicalValue.UNKNOWN_VALUE, true, 2],
  ] as const)(
    "evaluates condition %s (logical: %s) once and only its selected branch",
    (value, logical, selected) => {
      const condition = logical ? E.logical(value) : E.boolean(value === true);
      const branches = [E.string("then"), E.string("else")];
      if (logical) {
        branches.push(E.string("unknown"));
      }
      const conditionEvaluation = jest.spyOn(condition, "evaluate");
      const branchEvaluations = branches.map((branch) =>
        jest.spyOn(branch, "evaluate")
      );
      const localCtx = new Map<string, any>();

      expect(
        E.fun("IF", condition, ...branches).evaluate(ctxSimple, localCtx)
      ).toStrictEqual(
        new ExprEvalSuccessObj(
          StringValue.of(["then", "else", "unknown"][selected])
        )
      );
      expect(conditionEvaluation).toHaveBeenCalledTimes(1);
      expect(conditionEvaluation).toHaveBeenCalledWith(ctxSimple, localCtx);
      branchEvaluations.forEach((evaluation, index) => {
        expect(evaluation).toHaveBeenCalledTimes(index === selected ? 1 : 0);
      });
      expect(branchEvaluations[selected]).toHaveBeenCalledWith(
        ctxSimple,
        localCtx
      );
    }
  );

  it.each([
    ['if(true, toNumber("abc"), "ok")', ExprEvalStatus.MATH_ERROR],
    ['if(false, "ok", toNumber("abc"))', ExprEvalStatus.MATH_ERROR],
    ['if(UNKNOWN, "ok", "ok", toNumber("abc"))', ExprEvalStatus.MATH_ERROR],
  ])(
    "preserves condition and selected-branch errors in %s",
    (input, status) => {
      expect(IfcExpression.evaluate(input, ctxSimple)).toMatchObject({
        status,
      });
    }
  );

  it("does not evaluate either branch when the condition fails", () => {
    const condition = E.fun("TONUMBER", E.string("abc"));
    const thenValue = E.string("then");
    const elseValue = E.string("else");
    const thenEvaluation = jest.spyOn(thenValue, "evaluate");
    const elseEvaluation = jest.spyOn(elseValue, "evaluate");
    const expression = E.fun("IF", condition, thenValue, elseValue);
    expression.toExprString();

    expect(expression.evaluate(ctxSimple, new Map())).toMatchObject({
      status: ExprEvalStatus.MATH_ERROR,
    });
    expect(thenEvaluation).not.toHaveBeenCalled();
    expect(elseEvaluation).not.toHaveBeenCalled();
  });
});

describe("built-in argument evaluation", () => {
  it.each([
    [
      "CHOOSE skips the result of a false case",
      'choose([[false, toNumber("abc")], [true, 1]], 0)',
      new NumericValue(1),
    ],
    [
      "CHOOSE skips later conditions after a match",
      'choose([[true, 1], [toNumber("abc") == 0, 2]], 0)',
      new NumericValue(1),
    ],
    [
      "CHOOSE skips later case results after a match",
      'choose([[true, 1], [false, toNumber("abc")]], 0)',
      new NumericValue(1),
    ],
    [
      "CHOOSE skips the fallback after a match",
      'choose([[true, 1], [false, 2]], toNumber("abc"))',
      new NumericValue(1),
    ],
    [
      "MAP skips the result of a nonmatching key",
      'map(1, [[2, toNumber("abc")], [1, 10]], 0)',
      new NumericValue(10),
    ],
    [
      "MAP skips later keys after a match",
      'map(1, [[1, 10], [toNumber("abc"), 20]], 0)',
      new NumericValue(10),
    ],
    [
      "MAP skips later results after a match",
      'map(1, [[1, 10], [2, toNumber("abc")]], 0)',
      new NumericValue(10),
    ],
    [
      "MAP skips the fallback after a match",
      'map(1, [[1, 10], [2, 20]], toNumber("abc"))',
      new NumericValue(10),
    ],
    [
      "AND skips the right operand when the left is false",
      'and(false, toNumber("abc") == 0)',
      BooleanValue.false(),
    ],
    [
      "OR skips the right operand when the left is true",
      'or(true, toNumber("abc") == 0)',
      BooleanValue.true(),
    ],
    [
      "IMPLIES skips the right operand when the left is false",
      'implies(false, toNumber("abc") == 0)',
      BooleanValue.true(),
    ],
    [
      "XOR skips the right operand when the left is unknown",
      'xor(UNKNOWN, toNumber("abc") == 0)',
      LogicalValue.unknown(),
    ],
    [
      "AT skips unselected elements of an array literal",
      'at([1, toNumber("abc")], 0)',
      new NumericValue(1),
    ],
    [
      "AT resolves a negative index in a parenthesized array literal",
      'at(([toNumber("abc"), 2]), -1)',
      new NumericValue(2),
    ],
    [
      "OR preserves a logical result when it skips a logical operand",
      'or(true, toLogical(toNumber("abc") == 0))',
      LogicalValue.true(),
    ],
    [
      "AND preserves the runtime result type when the right operand has a union type",
      "and(false, if(true, toLogical(true), false))",
      LogicalValue.false(),
    ],
  ] as const)("%s", (_description, input, expected) => {
    expect(IfcExpression.evaluate(input, ctxSimple)).toStrictEqual(
      new ExprEvalSuccessObj(expected),
    );
  });

  it.each([
    'choose([[toNumber("abc") == 0, 1], [true, 2]], 0)',
    'choose([[true, toNumber("abc")], [false, 2]], 0)',
    'map(1, [[1, toNumber("abc")], [2, 20]], 0)',
    'map(3, [[1, 10], [2, 20]], toNumber("abc"))',
    'and(true, toNumber("abc") == 0)',
    'at([1, toNumber("abc")], 1)',
  ])("propagates errors from required inputs in %s", (input) => {
    expect(IfcExpression.evaluate(input, ctxSimple)).toMatchObject({
      status: ExprEvalStatus.MATH_ERROR,
    });
  });
});
