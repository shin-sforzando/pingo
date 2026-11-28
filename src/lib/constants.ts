/**
 * Application constants
 */

// Base URL for the application
export const BASE_URL =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_BASE_URL) ||
  "http://localhost:3000";

/**
 * Game ID configuration
 */
export const GAME_ID_LENGTH = 6;
export const GAME_ID_PATTERN = /^[A-Z0-9]{6}$/;

/**
 * Gemini API configuration
 * Note: "gemini-2.0-flash-001" is stable and fast, but does not support extension thinking.
 * "gemini-2.5-flash" supports extension thinking, but response times are slow and unit tests may fail.
 */
export const GEMINI_MODEL = "gemini-2.5-flash";

/**
 * Gemini thinking budget configuration
 * 0 = No thinking (fastest, equivalent to gemini-2.0-flash speed)
 * -1 = Dynamic thinking (model decides, slower but potentially more accurate)
 * 1000+ = Deep thinking (slowest, most accurate for complex tasks)
 *
 * For Pingo's image analysis use case, speed is prioritized over deep reasoning
 */
export const GEMINI_THINKING_BUDGET = 0;

/**
 * Number of subject candidates requested from AI generation.
 * More than NON_FREE_CELLS so duplicates can be dropped and extras remain
 * for the creator to swap in.
 */
export const SUBJECT_CANDIDATES_TO_GENERATE = 30;

/**
 * Bingo board configuration
 */
export const BOARD_SIZE = 5;
export const TOTAL_CELLS = BOARD_SIZE * BOARD_SIZE; // 25
export const BOARD_CENTER_COORD = Math.floor(BOARD_SIZE / 2); // 2 (center of [0,1,2,3,4])
export const CENTER_CELL_INDEX = Math.floor(TOTAL_CELLS / 2); // 12 (center of 0-24 array)
export const NON_FREE_CELLS = TOTAL_CELLS - 1; // 24 (excluding center FREE cell)

/**
 * Game and user limits
 */
export const MAX_GAMES_PER_USER = 10; // Maximum games per user (cumulative, including ended games)
export const MAX_PARTICIPANTS_PER_GAME = 30; // Maximum participants per game

/**
 * Game expiration configuration (Issue #157)
 */
export const DEFAULT_GAME_EXPIRATION_DAYS = 30; // Default expiration
export const MAX_GAME_EXPIRATION_DAYS = 30; // Maximum expiration

/**
 * Temporary game creation restrictions (Issue #158)
 * Set flags to false to remove restrictions in the future
 */
export const TEMPORARY_GAME_RESTRICTIONS = {
  // Public game setting
  forcePublicGame: true,
  defaultIsPublic: true,

  // Photo sharing setting
  forcePhotoSharingOff: true,
  hidePhotoSharingOption: true, // Completely hide from UI

  // Skip checks settings
  forceSubjectsCheckEnabled: false,
  forceImageCheckEnabled: true,

  // Max submissions per user
  fixedMaxSubmissions: true,
} as const;

/**
 * Confidence threshold configuration (Issue #158)
 */
export const MIN_CONFIDENCE_THRESHOLD = 0.3; // Restricted from 0.0
export const MAX_CONFIDENCE_THRESHOLD = 0.9; // Restricted from 1.0
// Also the zod default for confidenceThreshold in gameSchema and gameCreationSchema,
// so changing it changes the value stored for games created without one
export const DEFAULT_CONFIDENCE_THRESHOLD = 0.5;

/**
 * Max submissions per user (Issue #158)
 *
 * Also the zod default for maxSubmissionsPerUser in gameSchema and
 * gameCreationSchema. When lifting the #158 restriction, decide separately
 * whether the schema default should follow; the schema upper bound is
 * MAX_SUBMISSIONS_PER_USER_LIMIT and does not depend on this value.
 */
export const FIXED_MAX_SUBMISSIONS_PER_USER = 30;

/**
 * Upper bound the schemas accept for submissions per user.
 * Kept separate from FIXED_MAX_SUBMISSIONS_PER_USER: that value is a temporary
 * product restriction enforced in the app, while this one defines valid data,
 * so lifting the restriction needs no schema change or data migration.
 */
export const MAX_SUBMISSIONS_PER_USER_LIMIT = 100;
