/**
 * Resolves a dotted text key (`settings.title`) in a nested text object.
 * `undefined` for unknown keys, inherited properties and groups.
 */
export function resolveTextKey(root: object, key: string): string | undefined {
  let node: unknown = root;
  for (const part of key.split('.')) {
    if (typeof node !== 'object' || node === null || !Object.hasOwn(node, part)) {
      return undefined;
    }
    node = (node as Readonly<Record<string, unknown>>)[part];
  }
  return typeof node === 'string' ? node : undefined;
}
