/**
 * Грубое автоопределение пола по фамилии (первому слову ФИО):
 * «…в» → мужской, «…а» → женский.
 */
export function detectGenderBySurname(
  fullName: string,
): "male" | "female" | null {
  const surname = fullName.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  if (!surname) return null;

  if (surname.endsWith("в") || surname.endsWith("н")) return "male";
  if (surname.endsWith("а")) return "female";

  return null;
}
