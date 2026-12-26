/** `T` after a trip through JSON: what a client of the API really gets. A `Date` or a
 *  `Decimal` arrives as text. */
export type Json<T> = T extends string | number | boolean | null | undefined
  ? T
  : T extends { toJSON(): infer Text }
    ? Text
    : T extends object
      ? { [K in keyof T]: Json<T[K]> }
      : T;
