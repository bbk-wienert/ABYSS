/** Exhaustiveness guard for discriminated unions: `default: return assertNever(x)`. */
export function assertNever(value: never, context = 'value'): never {
  throw new Error(`Unexpected ${context}: ${String(value)}`);
}
