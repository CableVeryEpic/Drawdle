const MAX_WORD_POOL_SIZE = 40;
const MIN_WORD_POOL_SIZE = 1;
const MAX_WORD_LENGTH = 32;

export function isWordPool(value: unknown): value is string[] {
  if (
    !Array.isArray(value) ||
    value.length < MIN_WORD_POOL_SIZE ||
    value.length > MAX_WORD_POOL_SIZE
  ) {
    return false;
  }

  const normalizedWords = value.map((word) =>
    typeof word === "string" ? word.trim().toLowerCase() : "",
  );

  return (
    normalizedWords.every(
      (word) => word.length > 0 && word.length <= MAX_WORD_LENGTH,
    ) && new Set(normalizedWords).size === normalizedWords.length
  );
}
