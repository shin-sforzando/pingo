import { describe, expect, it } from "vitest";
import { normalizeSubjectCheck } from "./subject-check";

describe("normalizeSubjectCheck", () => {
  const issue = { subject: "Cigarette", reason: "Tobacco is not allowed" };

  it("approves ok: true with an empty issues array (Gemini 3 shape)", () => {
    expect(normalizeSubjectCheck({ ok: true, issues: [] })).toEqual({
      ok: true,
    });
  });

  it("approves ok: true without an issues field (Gemini 2.5 shape)", () => {
    expect(normalizeSubjectCheck({ ok: true })).toEqual({ ok: true });
  });

  it("approves ok: true with issues: null", () => {
    expect(normalizeSubjectCheck({ ok: true, issues: null })).toEqual({
      ok: true,
    });
  });

  it("rejects when issues are reported", () => {
    expect(normalizeSubjectCheck({ ok: false, issues: [issue] })).toEqual({
      ok: false,
      issues: [issue],
    });
  });

  it("rejects when issues are reported even if ok is true", () => {
    expect(normalizeSubjectCheck({ ok: true, issues: [issue] })).toEqual({
      ok: false,
      issues: [issue],
    });
  });

  it("fails closed when ok is false but issues are empty", () => {
    expect(normalizeSubjectCheck({ ok: false, issues: [] })).toEqual({
      ok: false,
      issues: [],
    });
  });

  it("fails closed when ok is missing", () => {
    expect(normalizeSubjectCheck({})).toEqual({ ok: false, issues: [] });
  });

  it("fails closed when issues are malformed", () => {
    expect(
      normalizeSubjectCheck({ ok: true, issues: [{ subject: "Gun" }] }),
    ).toEqual({ ok: false, issues: [] });
  });

  it("fails closed for a non-object response", () => {
    expect(normalizeSubjectCheck(null)).toEqual({ ok: false, issues: [] });
    expect(normalizeSubjectCheck("ok")).toEqual({ ok: false, issues: [] });
  });
});
