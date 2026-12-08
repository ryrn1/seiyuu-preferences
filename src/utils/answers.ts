export const MAX_CUSTOM_LENGTH = 300;
export function isCustomAnswer(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= MAX_CUSTOM_LENGTH
  );
}
export function isAnswered(value: unknown) {
  return typeof value === "number" || isCustomAnswer(value);
}
