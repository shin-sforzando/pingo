import { useCallback, useEffect, useState } from "react";
import type { Participant } from "@/components/game/ParticipantsList";
import { useAuth } from "@/contexts/AuthContext";
import { useAuthenticatedFetch } from "@/hooks/useAuthenticatedFetch";
import { logger } from "@/lib/logger";
import type { Cell, Game, PlayerBoard, Submission } from "@/types/schema";

interface GameDataState {
  game: Game | null;
  gameBoard: Cell[] | null;
  playerBoard: PlayerBoard | null;
  participants: Participant[];
  submissions: Submission[];
  isLoading: boolean;
  error: string | null;
  isUploading: boolean;
}

/**
 * Hook for managing game data and real-time updates
 * Handles initial data loading, Firestore listeners, and data refresh operations
 */
export function useGameData(gameId: string) {
  const { user } = useAuth();
  const { authenticatedFetch } = useAuthenticatedFetch();
  const [state, setState] = useState<GameDataState>({
    game: null,
    gameBoard: null,
    playerBoard: null,
    participants: [],
    submissions: [],
    isLoading: true,
    error: null,
    isUploading: false,
  });

  /**
   * Refreshes participants data from API
   * Called after successful image submissions to update completion stats
   */
  const refreshParticipants = useCallback(async () => {
    if (!user || !gameId) return;

    try {
      const response = await authenticatedFetch(
        `/api/game/${gameId}/participants`,
      );

      if (response.ok) {
        const data = await response.json();
        setState((prev) => ({
          ...prev,
          participants: data.data || [],
        }));
      }
    } catch (error) {
      logger.error("Failed to refresh participants", { gameId, error });
    }
  }, [user, gameId, authenticatedFetch]);

  /**
   * Refreshes user's submissions data from API
   * Fetches latest submissions to show recent upload results
   */
  const refreshSubmissions = useCallback(async () => {
    if (!user || !gameId) return;

    try {
      const response = await authenticatedFetch(
        `/api/game/${gameId}/submission?userId=${user.id}&limit=10`,
      );

      if (response.ok) {
        const data = await response.json();
        setState((prev) => ({
          ...prev,
          submissions: data.data || [],
        }));
      } else {
        logger.error("Failed to fetch submissions", {
          gameId,
          status: response.status,
          statusText: response.statusText,
        });
        // Prevent infinite loading by setting empty array
        setState((prev) => ({
          ...prev,
          submissions: [],
        }));
      }
    } catch (error) {
      logger.error("Failed to refresh submissions", { gameId, error });
      setState((prev) => ({
        ...prev,
        submissions: [],
      }));
    }
  }, [user, gameId, authenticatedFetch]);

  /**
   * Loads initial game data from multiple API endpoints
   * Fetches game info, board layout, and player board state
   */
  const loadGameData = useCallback(async () => {
    if (!user || !gameId) {
      return;
    }

    try {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      // Fetch game data
      const gameResponse = await authenticatedFetch(`/api/game/${gameId}`);
      if (!gameResponse.ok) {
        const errorData = await gameResponse.json();
        throw new Error(errorData.error?.message || "Failed to load game");
      }
      const gameData = await gameResponse.json();
      const game: Game = gameData.data;

      // Fetch game board
      const gameBoardResponse = await authenticatedFetch(
        `/api/game/${gameId}/board`,
      );
      let gameBoard: Cell[] | null = null;
      if (gameBoardResponse.ok) {
        const gameBoardData = await gameBoardResponse.json();
        gameBoard = gameBoardData.data?.cells || [];
      } else {
        logger.warn("Failed to load game board", {
          gameId,
          status: gameBoardResponse.status,
        });
      }

      // Fetch player board
      const boardResponse = await authenticatedFetch(
        `/api/game/${gameId}/playerBoard/${user.id}`,
      );
      let playerBoard: PlayerBoard | null = null;
      if (boardResponse.ok) {
        const boardData = await boardResponse.json();
        playerBoard = boardData.data;
      } else {
        logger.warn("Failed to load player board", {
          gameId,
          userId: user.id,
          status: boardResponse.status,
        });
      }

      setState((prev) => ({
        ...prev,
        game,
        gameBoard,
        playerBoard,
        isLoading: false,
      }));

      // Load additional data in parallel
      // Only fetch submissions if user is participating in the game
      const isParticipating = user.participatingGames?.includes(gameId);
      if (isParticipating) {
        await Promise.all([refreshParticipants(), refreshSubmissions()]);
      } else {
        // Non-participants can see participants but not submissions
        await refreshParticipants();
      }
      logger.debug("Game data loaded", { gameId });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to load game data";
      logger.error("Failed to load game data", { gameId, error });
      setState((prev) => ({
        ...prev,
        error: errorMessage,
        isLoading: false,
      }));
    }
  }, [
    user,
    gameId,
    authenticatedFetch,
    refreshParticipants,
    refreshSubmissions,
  ]);

  /**
   * Sets up real-time Firestore listener for player board updates
   * Enables immediate UI updates when cells are opened via image submissions
   */
  useEffect(() => {
    if (!user || !gameId) {
      return;
    }

    let unsubscribe: (() => void) | undefined;

    const setupRealtimeListener = async () => {
      try {
        const { firestore } = await import("@/lib/firebase/client");
        const { doc, onSnapshot } = await import("firebase/firestore");

        const playerBoardRef = doc(
          firestore,
          "games",
          gameId,
          "playerBoards",
          user.id,
        );

        unsubscribe = onSnapshot(
          playerBoardRef,
          (doc) => {
            if (doc.exists()) {
              const data = doc.data();
              const playerBoard: PlayerBoard = {
                userId: data.userId,
                cells: data.cells || [], // Player's board layout (may be shuffled)
                cellStates: data.cellStates || {},
                completedLines: data.completedLines || [],
              };

              setState((prev) => ({
                ...prev,
                playerBoard,
              }));
            } else {
              logger.debug("Player board document does not exist", {
                gameId,
                userId: user.id,
              });
            }
          },
          (error) => {
            logger.error("Player board listener error", {
              gameId,
              userId: user.id,
              error,
            });
          },
        );
      } catch (error) {
        logger.error("Failed to set up player board listener", {
          gameId,
          userId: user.id,
          error,
        });
      }
    };

    setupRealtimeListener();

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [user, gameId]);

  // Load initial data on mount
  useEffect(() => {
    loadGameData();
  }, [loadGameData]);

  return {
    ...state,
    refreshParticipants,
    refreshSubmissions,
    setIsUploading: (isUploading: boolean) =>
      setState((prev) => ({ ...prev, isUploading })),
  };
}
