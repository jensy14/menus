export function toNumber(value: number | { toNumber: () => number; toString: () => string } | null | undefined) {
  if (value === null || value === undefined) {
    return 0;
  }

  if (typeof value === "number") {
    return value;
  }

  if (typeof value.toNumber === "function") {
    return value.toNumber();
  }

  return Number(value.toString());
}

export function toMoney(value: number | { toNumber: () => number; toString: () => string } | null | undefined) {
  return Number(toNumber(value).toFixed(2));
}
