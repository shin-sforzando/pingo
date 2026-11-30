import { z } from "zod";

const checkIssueSchema = z.object({
  subject: z.string(),
  reason: z.string(),
});

export type CheckIssue = z.infer<typeof checkIssueSchema>;

export interface CheckResponse {
  ok: boolean;
  issues?: CheckIssue[];
}

/**
 * Turn the model's structured output for a subject check into the API response.
 *
 * Lives outside the route file because Next.js route modules may only export
 * HTTP handlers, and this decision needs deterministic tests that the live-API
 * route tests cannot give.
 *
 * Fails closed: the check moderates a family-friendly game, so a rejection
 * without any usable issue (ok: false with empty or malformed issues) is still
 * a rejection. Only the shape seen from Gemini 3 when everything passes -
 * ok: true with `issues` empty or absent - is treated as approval.
 */
export function normalizeSubjectCheck(parsed: unknown): CheckResponse {
  const record =
    typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : {};

  const issuesResult = z.array(checkIssueSchema).safeParse(record.issues);
  const issues = issuesResult.success ? issuesResult.data : [];

  // Malformed issues count as a rejection too: dropping them silently would
  // let the subjects they flagged through. null means "no issues" like an
  // absent field, so it must not turn an approval into a rejection
  const hasMalformedIssues = record.issues != null && !issuesResult.success;

  if (issues.length > 0 || record.ok !== true || hasMalformedIssues) {
    return { ok: false, issues };
  }
  return { ok: true };
}
