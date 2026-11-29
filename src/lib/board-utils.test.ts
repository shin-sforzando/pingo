/**
 * Tests for board utility functions
 */
import { describe, expect, it } from "vitest";
import {
  BOARD_CENTER_COORD,
  BOARD_SIZE,
  CENTER_CELL_INDEX,
  NON_FREE_CELLS,
  TOTAL_CELLS,
} from "@/lib/constants";
import type { Cell } from "@/types/schema";
import {
  buildBoardCells,
  getCellAtPosition,
  isValidBoardStructure,
  shuffleBoardCells,
} from "./board-utils";

/**
 * Create a test board with TOTAL_CELLS cells
 */
function createTestBoard(): Cell[] {
  const cells: Cell[] = [];
  for (let y = 0; y < BOARD_SIZE; y++) {
    for (let x = 0; x < BOARD_SIZE; x++) {
      const index = y * BOARD_SIZE + x;
      cells.push({
        id: `cell_${index}`,
        position: { x, y },
        subject: `Subject ${index}`,
        isFree: x === BOARD_CENTER_COORD && y === BOARD_CENTER_COORD, // Center cell is FREE
      });
    }
  }
  return cells;
}

describe("shuffleBoardCells", () => {
  it("should return TOTAL_CELLS cells", () => {
    const originalCells = createTestBoard();
    const shuffledCells = shuffleBoardCells(originalCells);
    expect(shuffledCells).toHaveLength(TOTAL_CELLS);
  });

  it("should preserve cell IDs and subjects", () => {
    const originalCells = createTestBoard();
    const shuffledCells = shuffleBoardCells(originalCells);

    // Check that all IDs are preserved
    const originalIds = originalCells.map((c) => c.id).sort();
    const shuffledIds = shuffledCells.map((c) => c.id).sort();
    expect(shuffledIds).toEqual(originalIds);

    // Check that subjects match by ID (cell_id to subject mapping is preserved)
    for (const originalCell of originalCells) {
      const shuffledCell = shuffledCells.find((c) => c.id === originalCell.id);
      expect(shuffledCell).toBeDefined();
      expect(shuffledCell?.subject).toEqual(originalCell.subject);
      expect(shuffledCell?.isFree).toEqual(originalCell.isFree);
    }
  });

  it("should keep FREE cell at center position", () => {
    const originalCells = createTestBoard();
    const freeCell = originalCells.find((c) => c.isFree);
    expect(freeCell).toBeDefined();

    const shuffledCells = shuffleBoardCells(originalCells);
    const shuffledFreeCell = shuffledCells.find((c) => c.isFree);

    // FREE cell should be at center position after shuffle
    expect(shuffledFreeCell).toBeDefined();
    expect(shuffledFreeCell?.position).toEqual({
      x: BOARD_CENTER_COORD,
      y: BOARD_CENTER_COORD,
    });
    expect(shuffledFreeCell?.id).toBe(freeCell?.id);
    expect(shuffledFreeCell?.subject).toBe(freeCell?.subject);
  });

  it("should shuffle positions of non-FREE cells", () => {
    const originalCells = createTestBoard();

    // Run shuffle multiple times to check randomness
    let hasShuffled = false;
    for (let attempt = 0; attempt < 10; attempt++) {
      const shuffledCells = shuffleBoardCells(originalCells);

      // Compare positions by cell ID (excluding FREE cell)
      for (const originalCell of originalCells) {
        if (originalCell.isFree) continue; // Skip FREE cell

        const shuffledCell = shuffledCells.find(
          (c) => c.id === originalCell.id,
        );
        expect(shuffledCell).toBeDefined();

        // Check if position changed
        if (
          shuffledCell?.position.x !== originalCell.position.x ||
          shuffledCell?.position.y !== originalCell.position.y
        ) {
          hasShuffled = true;
          break;
        }
      }

      if (hasShuffled) break;
    }

    // In 10 attempts, at least one cell should have a different position
    expect(hasShuffled).toBe(true);
  });

  it("should throw error for invalid cell count", () => {
    const invalidCells = createTestBoard().slice(0, TOTAL_CELLS - 1);
    expect(() => shuffleBoardCells(invalidCells)).toThrow(
      `Board must have exactly ${TOTAL_CELLS} cells`,
    );
  });

  it("should throw error if FREE cell is missing", () => {
    const cellsWithoutFree = createTestBoard().map((c) => ({
      ...c,
      isFree: false, // Make all cells non-FREE
    }));

    expect(() => shuffleBoardCells(cellsWithoutFree)).toThrow(
      "FREE cell not found",
    );
  });

  it("should not modify original array", () => {
    const originalCells = createTestBoard();
    const originalCellsCopy = JSON.parse(JSON.stringify(originalCells));

    shuffleBoardCells(originalCells);

    // Original should remain unchanged
    expect(originalCells).toEqual(originalCellsCopy);
  });
});

describe("getCellAtPosition", () => {
  it("should return cell at specified position", () => {
    const cells = createTestBoard();
    const cell = getCellAtPosition(
      cells,
      BOARD_CENTER_COORD,
      BOARD_CENTER_COORD,
    );

    expect(cell).toBeDefined();
    expect(cell?.position).toEqual({
      x: BOARD_CENTER_COORD,
      y: BOARD_CENTER_COORD,
    });
  });

  it("should return undefined for non-existent position", () => {
    const cells = createTestBoard();
    const cell = getCellAtPosition(cells, 5, 5);

    expect(cell).toBeUndefined();
  });
});

describe("isValidBoardStructure", () => {
  it("should return true for valid board", () => {
    const cells = createTestBoard();
    expect(isValidBoardStructure(cells)).toBe(true);
  });

  it("should return false for board with wrong cell count", () => {
    const cells = createTestBoard().slice(0, TOTAL_CELLS - 1);
    expect(isValidBoardStructure(cells)).toBe(false);
  });

  it("should return false for board with missing positions", () => {
    const cells = createTestBoard();
    // Remove one cell and replace with duplicate
    cells.pop();
    cells.push({
      id: "cell_duplicate",
      position: { x: 0, y: 0 }, // Duplicate position
      subject: "Duplicate",
      isFree: false,
    });

    expect(isValidBoardStructure(cells)).toBe(false);
  });

  it("should return false for board without FREE center cell", () => {
    const cells = createTestBoard();
    const centerCell = cells.find(
      (c) =>
        c.position.x === BOARD_CENTER_COORD &&
        c.position.y === BOARD_CENTER_COORD,
    );
    if (centerCell) {
      centerCell.isFree = false; // Make center cell not FREE
    }

    expect(isValidBoardStructure(cells)).toBe(false);
  });
});

describe("buildBoardCells", () => {
  const subjects = Array.from(
    { length: NON_FREE_CELLS },
    (_, i) => `Subject ${i}`,
  );

  it("returns a full board with the FREE cell at the center", () => {
    const cells = buildBoardCells(subjects);

    expect(cells).toHaveLength(TOTAL_CELLS);
    expect(cells[CENTER_CELL_INDEX]).toEqual({
      id: `cell_${CENTER_CELL_INDEX}`,
      position: { x: BOARD_CENTER_COORD, y: BOARD_CENTER_COORD },
      subject: "FREE",
      isFree: true,
    });
    expect(cells.filter((cell) => cell.isFree)).toHaveLength(1);
  });

  it("places subjects in row-major order, skipping the center", () => {
    const cells = buildBoardCells(subjects);

    expect(cells[0]).toEqual({
      id: "cell_0",
      position: { x: 0, y: 0 },
      subject: "Subject 0",
      isFree: false,
    });
    // The subject right before the center keeps its index
    expect(cells[CENTER_CELL_INDEX - 1].subject).toBe(
      `Subject ${CENTER_CELL_INDEX - 1}`,
    );
    // The subject right after the center shifts back by one
    expect(cells[CENTER_CELL_INDEX + 1].subject).toBe(
      `Subject ${CENTER_CELL_INDEX}`,
    );
    expect(cells[TOTAL_CELLS - 1]).toEqual({
      id: `cell_${TOTAL_CELLS - 1}`,
      position: { x: BOARD_SIZE - 1, y: BOARD_SIZE - 1 },
      subject: `Subject ${NON_FREE_CELLS - 1}`,
      isFree: false,
    });
  });

  it("fills missing subjects with empty cells", () => {
    const cells = buildBoardCells(["Only one"]);

    expect(cells).toHaveLength(TOTAL_CELLS);
    expect(cells[0].subject).toBe("Only one");
    expect(
      cells.filter((cell) => !cell.isFree && cell.subject === ""),
    ).toHaveLength(NON_FREE_CELLS - 1);
  });

  it("returns an empty full board for no subjects", () => {
    const cells = buildBoardCells([]);

    expect(cells).toHaveLength(TOTAL_CELLS);
    expect(cells.filter((cell) => cell.subject === "")).toHaveLength(
      NON_FREE_CELLS,
    );
  });

  it("ignores subjects beyond the board capacity", () => {
    const cells = buildBoardCells([...subjects, "Extra 1", "Extra 2"]);

    expect(cells.map((cell) => cell.subject)).not.toContain("Extra 1");
    expect(cells.map((cell) => cell.subject)).not.toContain("Extra 2");
  });

  it("produces a structure accepted by isValidBoardStructure", () => {
    expect(isValidBoardStructure(buildBoardCells(subjects))).toBe(true);
  });
});
