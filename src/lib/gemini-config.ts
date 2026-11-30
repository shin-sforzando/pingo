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

// LOW is the lowest level gemini-3.8-flash accepts (MINIMAL returns 400
// "not supported for this model"); Gemini 3 cannot turn thinking off.
// Pingo favors response time over deeper reasoning
export const GEMINI_THINKING_CONFIG: ThinkingConfig = {
  thinkingLevel: ThinkingLevel.LOW,
};
