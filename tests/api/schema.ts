/**
 * Minimal contract check without extra dependencies: every field must exist
 * and have the expected type. Returns a list of problems, empty when the
 * object matches, so a failing test shows exactly which field broke.
 */
export type FieldType = 'string' | 'number' | 'boolean' | 'object';
export type Schema = Record<string, FieldType>;

export function contractErrors(value: unknown, schema: Schema): string[] {
  if (typeof value !== 'object' || value === null) {
    return ['response body is not an object'];
  }
  const obj = value as Record<string, unknown>;
  const errors: string[] = [];
  for (const [field, type] of Object.entries(schema)) {
    if (!(field in obj)) {
      errors.push(`missing field "${field}"`);
    } else if (typeof obj[field] !== type) {
      errors.push(`field "${field}" is ${typeof obj[field]}, expected ${type}`);
    }
  }
  return errors;
}

export const postSchema: Schema = {
  userId: 'number',
  id: 'number',
  title: 'string',
  body: 'string',
};
