import { type ThinkingConfig, ThinkingLevel } from "@google/genai";

/**
 * Gemini model and thinking settings shared by every Gemini-backed API route.
 *
 * Kept out of constants.ts because that file is imported by client components,
 * and the ThinkingLevel enum is a runtime value that would pull @google/genai
 * into the browser bundle.
 *
 * gemini-2.5-flash shuts down on 2026-12-01 and already rejects new API keys.
 * Subject generation does not use gemini-3.5-flash-lite, although it is about
 * 3x faster: it sometimes writes non-existent Japanese words (e.g. garbled
 * kanji in generated subjects), and subjects are Pingo's main Japanese text.
 * Measurements are in PR #189. The per-photo routes use it anyway, see
 * GEMINI_IMAGE_MODEL.
 */
export const GEMINI_MODEL = "gemini-3.8-flash";

/**
 * Model for the per-photo routes (appropriateness check and cell matching).
 *
 * Players wait on these for every photo, and gemini-3.8-flash took about 4s
 * for the check plus 6s for the analysis; flash-lite takes under 2s each.
 * The trade-off was accepted knowingly: on free stock photos (#190) it
 * matched a few unrelated photos with high confidence (2-3 of 22 judgments),
 * which can open a cell by mistake. Its Japanese critiques also drop a
 * character now and then (2 of 11), which was accepted for a one-line
 * comment that players read once.
 */
export const GEMINI_IMAGE_MODEL = "gemini-3.5-flash-lite";

// LOW is the lowest level gemini-3.8-flash accepts (MINIMAL returns 400
// "not supported for this model"); Gemini 3 cannot turn thinking off.
// flash-lite accepts MINIMAL, but LOW is shared so both models get the same
// config; the #190 benchmark ran flash-lite with LOW.
// Pingo favors response time over deeper reasoning
export const GEMINI_THINKING_CONFIG: ThinkingConfig = {
  thinkingLevel: ThinkingLevel.LOW,
};
