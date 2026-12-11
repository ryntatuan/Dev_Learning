/**
 * Pure assertion helpers shared between the browser Worker sandbox and Node verification.
 */
export function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') {
    return false;
  }
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }
  if (a instanceof RegExp && b instanceof RegExp) {
    return a.source === b.source && a.flags === b.flags;
  }
  if (a instanceof Set && b instanceof Set) {
    if (a.size !== b.size) return false;
    for (const v of a) {
      if (!b.has(v)) return false;
    }
    return true;
  }
  if (a instanceof Map && b instanceof Map) {
    if (a.size !== b.size) return false;
    for (const [k, v] of a) {
      if (!b.has(k) || !deepEqual(v, b.get(k))) return false;
    }
    return true;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
    if (!deepEqual(a[key], b[key])) return false;
  }
  return true;
}

export const ASSERTION_HELPER_SOURCE = `
  const __deepEqual = ${deepEqual.toString()};
  const __fmt = (v) => {
    try {
      if (v instanceof Set) return 'Set(' + JSON.stringify(Array.from(v)) + ')';
      if (v instanceof Map) return 'Map(' + JSON.stringify(Array.from(v.entries())) + ')';
      if (typeof v === 'undefined') return 'undefined';
      return JSON.stringify(v);
    } catch {
      return String(v);
    }
  };
  const assertEqual = (actual, expected, msg) => {
    if (!Object.is(actual, expected)) {
      throw new Error((msg ? msg + ' — ' : '') + 'Expected ' + __fmt(expected) + ', got ' + __fmt(actual));
    }
  };
  const assertDeepEqual = (actual, expected, msg) => {
    if (!__deepEqual(actual, expected)) {
      throw new Error((msg ? msg + ' — ' : '') + 'Expected ' + __fmt(expected) + ', got ' + __fmt(actual));
    }
  };
  const assertTrue = (cond, msg = 'Assertion failed') => {
    if (!cond) throw new Error(msg);
  };
  const assertType = (val, expectedType, msg) => {
    const actualType = Array.isArray(val) ? 'array' : val === null ? 'null' : typeof val;
    if (actualType !== expectedType) {
      throw new Error((msg ? msg + ' — ' : '') + 'Expected type "' + expectedType + '", got "' + actualType + '"');
    }
  };
  const assertIncludes = (collection, item, msg) => {
    const has = typeof collection === 'string' || Array.isArray(collection)
      ? collection.includes(item)
      : collection instanceof Set || collection instanceof Map
        ? collection.has(item)
        : false;
    if (!has) {
      throw new Error((msg ? msg + ' — ' : '') + 'Expected collection to include ' + __fmt(item));
    }
  };
`;
