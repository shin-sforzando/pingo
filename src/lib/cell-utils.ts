import { logger } from "@/lib/logger";
import type { Cell } from "@/types/schema";

/**
 * Resolve matchedCellId to actual cell ID
 *
 * Gemini API sometimes returns subject name instead of cell ID.
 * This function handles the fallback: if matchedCellId looks like a subject name,
 * it searches for the cell with that subject and returns the actual cell ID.
 *
 * @param matchedCellId - The cell ID or subject name returned by Gemini
 * @param availableCells - List of cells to search from
 * @returns The resolved cell ID, or null if not found
 */
export function resolveCellId(
  matchedCellId: string | null,
  availableCells: Cell[],
): string | null {
  if (!matchedCellId) {
    return null;
  }

  // If it's already in correct format (cell_N), return as-is
  if (matchedCellId.startsWith("cell_")) {
    return matchedCellId;
  }

  // If it's in incorrect format (cell-N), normalize to cell_N
  if (matchedCellId.startsWith("cell-")) {
    const normalized = matchedCellId.replace("cell-", "cell_");
    logger.debug("Normalized cell-N to cell_N", {
      original: matchedCellId,
      normalized,
    });
    return normalized;
  }

  // Otherwise, treat it as a subject name and search for the cell
  const matchedCell = availableCells.find(
    (cell) => cell.subject === matchedCellId || cell.id === matchedCellId,
  );

  if (matchedCell) {
    logger.debug("Resolved cell ID from subject name", {
      originalMatchedCellId: matchedCellId,
      correctedCellId: matchedCell.id,
    });
    return matchedCell.id;
  }

  logger.debug("Could not resolve cell ID from subject name", {
    matchedCellId,
    availableCellsCount: availableCells.length,
  });
  return null;
}

/**
 * Get cell subject by cell ID
 *
 * @param cellId - The cell ID
 * @param cells - List of cells to search from
 * @returns The cell subject, or null if not found
 */
export function getCellSubject(
  cellId: string | null,
  cells: Cell[],
): string | null {
  if (!cellId) return null;

  const cell = cells.find((c) => c.id === cellId);
  return cell?.subject ?? null;
}
