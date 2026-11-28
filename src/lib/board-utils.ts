/**
 * Board utility functions
 */
import {
  BOARD_CENTER_COORD,
  BOARD_SIZE,
  CENTER_CELL_INDEX,
  NON_FREE_CELLS,
  TOTAL_CELLS,
} from "@/lib/constants";
import type { Cell } from "@/types/schema";

/**
 * Build the full 5x5 board from subject texts in row-major order.
 *
 * Always returns TOTAL_CELLS cells with the FREE cell at the center, so the
 * board preview can be derived from subjects instead of kept in sync by hand.
 * Only the first NON_FREE_CELLS subjects are used; missing ones become empty
 * cells, so a partially filled subject list still renders a complete board.
 *
 * @param subjectTexts Subject texts in display order
 * @returns 25 cells with ids `cell_0`..`cell_24`
 */
export function buildBoardCells(subjectTexts: readonly string[]): Cell[] {
  const boardSubjects = subjectTexts.slice(0, NON_FREE_CELLS);
  const cells: Cell[] = [];

  for (let y = 0; y < BOARD_SIZE; y++) {
    for (let x = 0; x < BOARD_SIZE; x++) {
      const index = y * BOARD_SIZE + x;

      if (x === BOARD_CENTER_COORD && y === BOARD_CENTER_COORD) {
        cells.push({
          id: `cell_${index}`,
          position: { x, y },
          subject: "FREE",
          isFree: true,
        });
        continue;
      }

      // Subjects skip the center slot, so indices after it shift back by one
      const subjectIndex = index < CENTER_CELL_INDEX ? index : index - 1;
      cells.push({
        id: `cell_${index}`,
        position: { x, y },
        subject: boardSubjects[subjectIndex] ?? "",
        isFree: false,
      });
    }
  }

  return cells;
}

/**
 * Shuffle board cells using Fisher-Yates algorithm
 * while keeping the center FREE cell at position (2,2)
 *
 * Why shuffle positions instead of subjects:
 * - Maintains cell_id to subject mapping across all players
 * - Enables cross-player queries by subject (e.g., "show all 'milk' photos")
 * - Allows game admin to update subjects globally
 *
 * @param cells Original board cells (25 cells)
 * @returns New array of cells with shuffled positions
 */
export function shuffleBoardCells(cells: Cell[]): Cell[] {
  // Validate input
  if (cells.length !== TOTAL_CELLS) {
    throw new Error(`Board must have exactly ${TOTAL_CELLS} cells`);
  }

  // Find the FREE cell (should be at center position in master board)
  const freeCellIndex = cells.findIndex((cell) => cell.isFree);

  if (freeCellIndex === -1) {
    throw new Error("FREE cell not found");
  }

  // Extract positions from all cells except the FREE cell
  const positions = cells
    .map((cell, index) => ({ position: cell.position, index }))
    .filter((_, index) => index !== freeCellIndex)
    .map((item) => item.position);

  // Fisher-Yates shuffle algorithm for positions
  for (let i = positions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }

  // Create shuffled cells array
  const shuffledCells: Cell[] = [];

  // Assign shuffled positions back to cells (excluding FREE cell)
  let positionIndex = 0;
  for (let i = 0; i < cells.length; i++) {
    if (i === freeCellIndex) {
      // FREE cell always goes to center position
      shuffledCells.push({
        ...cells[i],
        position: { x: BOARD_CENTER_COORD, y: BOARD_CENTER_COORD },
      });
    } else {
      // Other cells get shuffled positions
      shuffledCells.push({
        ...cells[i],
        position: positions[positionIndex],
      });
      positionIndex++;
    }
  }

  return shuffledCells;
}

/**
 * Get cell at specific position
 *
 * @param cells Board cells
 * @param x X coordinate (0-4)
 * @param y Y coordinate (0-4)
 * @returns Cell at the specified position or undefined
 */
export function getCellAtPosition(
  cells: Cell[],
  x: number,
  y: number,
): Cell | undefined {
  return cells.find((cell) => cell.position.x === x && cell.position.y === y);
}

/**
 * Check if board has valid structure
 *
 * @param cells Board cells
 * @returns True if board structure is valid
 */
export function isValidBoardStructure(cells: Cell[]): boolean {
  // Must have exactly TOTAL_CELLS cells
  if (cells.length !== TOTAL_CELLS) {
    return false;
  }

  // Create position map for O(1) lookups (instead of O(n) with getCellAtPosition)
  // Why: Optimizes O(n²) → O(n) by building the map once and reusing it
  const positionMap = new Map<string, Cell>();
  for (const cell of cells) {
    const key = `${cell.position.x},${cell.position.y}`;
    // Check for duplicate positions
    if (positionMap.has(key)) {
      return false;
    }
    positionMap.set(key, cell);
  }

  // Check that all positions are present
  for (let x = 0; x < BOARD_SIZE; x++) {
    for (let y = 0; y < BOARD_SIZE; y++) {
      if (!positionMap.has(`${x},${y}`)) {
        return false;
      }
    }
  }

  // Check that center cell is FREE
  const centerCell = positionMap.get(
    `${BOARD_CENTER_COORD},${BOARD_CENTER_COORD}`,
  );
  if (!centerCell?.isFree) {
    return false;
  }

  return true;
}
