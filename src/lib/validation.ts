export interface ValidationIssue {
  field: string;
  message: string;
}

export const MAX_NAME_LENGTH = 120;

export const validateName = (value: string, label: string): string | null => {
  const trimmed = value.trim();
  if (!trimmed) return `Enter a ${label}.`;
  if (trimmed.length > MAX_NAME_LENGTH)
    return `A ${label} can be at most ${MAX_NAME_LENGTH} characters.`;
  return null;
};
