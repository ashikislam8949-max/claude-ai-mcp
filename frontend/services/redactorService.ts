import { REDACTION_RULES } from '../constants';
import { RedactResult } from '../types';

export function redactSensitiveData(input: string): RedactResult {
  let out = input;
  let count = 0;
  const categories: Record<string, number> = {};

  for (const rule of REDACTION_RULES) {
    out = out.replace(rule.regex, () => {
      count += 1;
      categories[rule.category] = (categories[rule.category] || 0) + 1;
      return rule.token;
    });
  }

  return {
    sanitizedText: out,
    redactedCount: count,
    categories,
    stored: false
  };
}
