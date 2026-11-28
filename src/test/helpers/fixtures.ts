/**
 * Pure fixture factories shared by tests and Storybook stories.
 *
 * Kept free of firebase-admin and vitest imports so stories can use them
 * without pulling server-only or test-runner code into the browser bundle.
 * Defaults satisfy the zod-derived types, so a schema change surfaces here
 * once instead of in every hand-written mock object.
 */
import { GameStatus } from "@/types/common";
import type { CellState, Game, PlayerBoard } from "@/types/schema";

// Valid ULIDs so fixtures also pass runtime zod validation
export const FIXTURE_CREATOR_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9A0";
export const FIXTURE_USER_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9A1";
export const FIXTURE_SUBMISSION_ID = "01J9Z8Y7X6W5V4T3S2R1Q0P9A2";

// Fixed dates keep snapshots and assertions deterministic
const FIXTURE_CREATED_AT = new Date("2025-01-01T00:00:00.000Z");
const FIXTURE_EXPIRES_AT = new Date("2099-12-31T23:59:59.000Z");

export function createMockGame(overrides: Partial<Game> = {}): Game {
  return {
    id: "ABC123",
    title: "Test Game",
    theme: "Test Theme",
    creatorId: FIXTURE_CREATOR_ID,
    createdAt: FIXTURE_CREATED_AT,
    updatedAt: null,
    expiresAt: FIXTURE_EXPIRES_AT,
    isPublic: false,
    isPhotoSharingEnabled: true,
    skipImageCheck: false,
    isShuffleEnabled: false,
    requiredBingoLines: 1,
    confidenceThreshold: 0.5,
    maxSubmissionsPerUser: 30,
    status: GameStatus.ACTIVE,
    ...overrides,
  };
}

export function createClosedCellState(): CellState {
  return { isOpen: false, openedAt: null, openedBySubmissionId: null };
}

export function createOpenedCellState(
  overrides: Partial<CellState> = {},
): CellState {
  return {
    isOpen: true,
    openedAt: FIXTURE_CREATED_AT,
    openedBySubmissionId: FIXTURE_SUBMISSION_ID,
    ...overrides,
  };
}

export function createMockPlayerBoard(
  overrides: Partial<PlayerBoard> = {},
): PlayerBoard {
  return {
    userId: FIXTURE_USER_ID,
    cells: [],
    cellStates: {},
    completedLines: [],
    ...overrides,
  };
}
