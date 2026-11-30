import { type ThinkingConfig, ThinkingLevel } from "@google/genai";

/**
 * Gemini model and thinking settings shared by every Gemini-backed API route.
 *
 * Kept out of constants.ts because that file is imported by client components,
 * and the ThinkingLevel enum is a runtime value that would pull @google/genai
 * into the browser bundle.
 *
 * gemini-2.5-flash shuts down on 2026-12-01 and already rejects new API keys.
 * Not gemini-3.5-flash-lite, although it is about 3x faster: it sometimes
 * writes non-existent Japanese words (e.g. garbled kanji in generated
 * subjects), and Japanese is Pingo's main language. Measurements are in PR #189.
 */
export const GEMINI_MODEL = "gemini-3.8-flash";

/**
 * Model for the per-photo routes (appropriateness check and cell matching).
 *
 * Players wait on these for every photo, and gemini-3.8-flash took about 4s
 * for the check plus 6s for the analysis; flash-lite takes under 2s each.
 * The trade-off was accepted knowingly: on free stock photos (#190) it
 * matched a few unrelated photos with high confidence (2-3 of 22 judgments),
 * which can open a cell by mistake.
 */
export const GEMINI_IMAGE_MODEL = "gemini-3.5-flash-lite";

// LOW is the lowest level gemini-3.8-flash accepts (MINIMAL returns 400
// "not supported for this model"); Gemini 3 cannot turn thinking off.
// Pingo favors response time over deeper reasoning
export const GEMINI_THINKING_CONFIG: ThinkingConfig = {
  thinkingLevel: ThinkingLevel.LOW,
};
