import { describe, expect, it } from "vitest";
import { cellStateSchema, gameSchema, playerBoardSchema } from "@/types/schema";
import {
  createClosedCellState,
  createMockGame,
  createMockPlayerBoard,
  createOpenedCellState,
} from "./fixtures";

// Fixtures are typed against the zod-inferred types, but TypeScript cannot see
// runtime refinements (regex, ULID, lengths). These tests catch a fixture that
// silently stops being valid data when a schema or constant changes.
describe("fixtures stay valid against the zod schemas", () => {
  it("createMockGame() passes gameSchema", () => {
    expect(gameSchema.safeParse(createMockGame()).success).toBe(true);
  });

  it("createMockPlayerBoard() passes playerBoardSchema", () => {
    expect(playerBoardSchema.safeParse(createMockPlayerBoard()).success).toBe(
      true,
    );
  });

  it("cell state fixtures pass cellStateSchema", () => {
    expect(cellStateSchema.safeParse(createClosedCellState()).success).toBe(
      true,
    );
    expect(cellStateSchema.safeParse(createOpenedCellState()).success).toBe(
      true,
    );
  });

  it("a player board with opened cells passes playerBoardSchema", () => {
    const board = createMockPlayerBoard();
    board.cellStates = {
      [board.cells[0].id]: createOpenedCellState(),
      [board.cells[1].id]: createClosedCellState(),
    };

    expect(playerBoardSchema.safeParse(board).success).toBe(true);
  });
});
