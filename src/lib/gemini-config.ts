import { type ThinkingConfig, ThinkingLevel } from "@google/genai";

/**
 * Gemini model and thinking settings shared by every Gemini-backed API route.
 *
 * Kept out of constants.ts because that file is imported by client components,
 * and the ThinkingLevel enum is a runtime value that would pull @google/genai
 * into the browser bundle.
 *
 * gemini-2.5-flash was retired on 2026-12-01 (new API keys already got 404).
 * Measured on the subjects/check and subjects/generate tests (2026-11-30),
 * before the check prompt was made explicit about tobacco and duplicates:
 * - gemini-3.5-flash-lite: about 3.5x faster than gemini-3.8-flash
 * - gemini-3.8-flash (LOW): 86s per run, and still let cigarettes and alcohol
 *   through, which matters most for a family-friendly game
 */
export const GEMINI_MODEL = "gemini-3.5-flash-lite";

// LOW rather than MINIMAL (flash-lite's default): with MINIMAL the subject
// check flipped between runs on everyday objects such as knives, while LOW
// was steady at about the same latency (~25s for the whole test file)
export const GEMINI_THINKING_CONFIG: ThinkingConfig = {
  thinkingLevel: ThinkingLevel.LOW,
};
