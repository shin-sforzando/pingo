import { GoogleGenAI, Type } from "@google/genai";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveCellId } from "@/lib/cell-utils";
import { adminAuth } from "@/lib/firebase/admin";
import {
  AdminGameBoardService,
  AdminGameParticipationService,
  AdminGameService,
  AdminPlayerBoardService,
} from "@/lib/firebase/admin-collections";
import {
  GEMINI_IMAGE_MODEL,
  GEMINI_THINKING_CONFIG,
} from "@/lib/gemini-config";
import { logger } from "@/lib/logger";
import type { ApiResponse } from "@/types/common";
import { AcceptanceStatus } from "@/types/common";
import type { AnalysisResult, Cell } from "@/types/schema";
import { analysisResultSchema } from "@/types/schema";

// Request body schema
const analyzeRequestSchema = z.object({
  submissionId: z.ulid(),
  imageUrl: z.string().url(),
});

// Gemini response schema for structured output
const responseSchema = {
  type: Type.OBJECT,
  properties: {
    matchedCellId: {
      type: Type.STRING,
      description: "ID of the matched cell, null if no match",
      nullable: true,
    },
    confidence: {
      type: Type.NUMBER,
      description: "Confidence score between 0.0 and 1.0",
    },
    critique_ja: {
      type: Type.STRING,
      description:
        "Comprehensive analysis in Japanese (minimum 3-4 sentences): specific objects/scenes, visual characteristics, relation to bingo cells, thorough match/no-match explanation",
    },
    critique_en: {
      type: Type.STRING,
      description:
        "Comprehensive analysis in English (minimum 3-4 sentences): specific objects/scenes, visual characteristics, relation to bingo cells, thorough match/no-match explanation",
    },
    acceptanceStatus: {
      type: Type.STRING,
      description: "Final acceptance status",
      enum: Object.values(AcceptanceStatus),
    },
  },
  // analysisResultSchema rejects a response without these, and Gemini omits
  // optional fields now and then (seen with confidence), which became a 500.
  // matchedCellId is listed too so the model states "no match" as null
  required: [
    "matchedCellId",
    "confidence",
    "critique_ja",
    "critique_en",
    "acceptanceStatus",
  ],
};

// Initialize Gemini AI
if (!process.env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY environment variable is not set");
}
const genAI = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

/**
 * Authenticate user and return user ID
 */
async function authenticateUser(
  request: NextRequest,
): Promise<string | NextResponse<ApiResponse<never>>> {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "MISSING_TOKEN",
          message: "Missing authentication token",
        },
      },
      { status: 401 },
    );
  }

  try {
    const token = authHeader.substring(7);
    const decodedToken = await adminAuth.verifyIdToken(token);
    return decodedToken.uid;
  } catch (_error) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INVALID_TOKEN",
          message: "Invalid authentication token",
        },
      },
      { status: 401 },
    );
  }
}

/**
 * Verify user is a game participant
 */
async function verifyGameParticipant(
  gameId: string,
  userId: string,
): Promise<NextResponse<ApiResponse<never>> | null> {
  const isParticipant = await AdminGameParticipationService.isParticipant(
    gameId,
    userId,
  );

  if (!isParticipant) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "NOT_PARTICIPANT",
          message: "User is not a participant in this game",
        },
      },
      { status: 403 },
    );
  }

  return null;
}

/**
 * Get available cells (not yet opened) for the user
 */
async function getAvailableCells(
  gameId: string,
  userId: string,
): Promise<Cell[]> {
  // Get game board
  const gameBoard = await AdminGameBoardService.getGameBoard(gameId);
  if (!gameBoard) {
    throw new Error("Game board not found");
  }

  // Get player board to check which cells are already open
  const playerBoard = await AdminPlayerBoardService.getPlayerBoard(
    gameId,
    userId,
  );

  if (!playerBoard) {
    // If no player board exists, all cells are available except FREE cells
    return gameBoard.cells.filter((cell: Cell) => !cell.isFree);
  }

  // Filter out already opened cells and FREE cells
  return gameBoard.cells.filter((cell: Cell) => {
    if (cell.isFree) return false;
    const cellState = playerBoard.cellStates[cell.id];
    return !cellState?.isOpen;
  });
}

/**
 * Generate analysis prompt for Gemini
 */
function getAnalysisPrompt(availableCells: Cell[], gameTheme: string): string {
  return `You are an expert image analyzer for a photo bingo game.

Analyze the provided image and determine if it matches any of the available bingo cells.

Game Theme: ${gameTheme}

Available Cells (not yet opened):
${availableCells
  .map(
    (cell, index) => `${index + 1}. ID: ${cell.id}, Subject: "${cell.subject}"`,
  )
  .join("\n")}

Analysis Criteria:
1. The image must clearly show the subject described in one of the available cells
2. The subject must be the main focus or clearly visible in the image
3. The image must be appropriate for all ages (no offensive content)
4. Confidence threshold will be applied by the system (you provide raw confidence)

Provide:
- matchedCellId: The EXACT cell ID from the list above (e.g., "cell_0", "cell_13"). MUST use the exact format with underscore "_", NOT hyphen "-". Return null if no good match.
- confidence: Confidence score from 0.0 to 1.0 (be conservative but fair)
- critique_ja: Comprehensive explanation in Japanese (minimum 3-4 sentences). Describe in detail: what specific objects/scenes you see in the image, their visual characteristics and context, how they relate to each available bingo cell subject, and a thorough explanation of why they match or don't match. (日本語で最低3-4文の包括的な説明。画像内の具体的な物体・シーン、その視覚的特徴と文脈、各利用可能なビンゴセルの被写体との関連性、そしてマッチする/しない理由を詳しく説明してください。)
- critique_en: Comprehensive explanation in English (minimum 3-4 sentences). Describe in detail: what specific objects/scenes you see in the image, their visual characteristics and context, how they relate to each available bingo cell subject, and a thorough explanation of why they match or don't match.
- acceptanceStatus: "accepted" (good match), "no_match" (no suitable match), or "inappropriate_content" (inappropriate image)

IMPORTANT: When returning matchedCellId, copy the EXACT cell ID from the "Available Cells" list above. Use underscore "_" format (e.g., "cell_0", "cell_13"), NOT hyphen "-" format (e.g., "cell-0", "cell-13").

Be thorough in your analysis but conservative in matching. Only match if you're reasonably confident the image shows the requested subject.`;
}

/**
 * Fetch image as base64 for Gemini API
 */
async function fetchImageAsBase64(imageUrl: string): Promise<string> {
  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch image: ${response.statusText}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  return base64;
}

/**
 * POST /api/game/[gameId]/submission/analyze
 * Analyze uploaded image and determine if it matches any available cells
 *
 * Single Responsibility: Image analysis and bingo matching only
 * Note: Does NOT update game state - state updates should be done via /api/game/[gameId]/submission
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ gameId: string }> },
): Promise<NextResponse<ApiResponse<AnalysisResult>>> {
  try {
    const { gameId } = await params;

    // Authenticate user
    const authResult = await authenticateUser(request);
    if (authResult instanceof NextResponse) return authResult;
    const userId = authResult;

    // Parse request body
    const body = await request.json();
    const { submissionId, imageUrl } = analyzeRequestSchema.parse(body);

    // Verify user is game participant
    const participantCheck = await verifyGameParticipant(gameId, userId);
    if (participantCheck) return participantCheck;

    // Get game information
    const game = await AdminGameService.getGame(gameId);
    if (!game) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "GAME_NOT_FOUND",
            message: "Game not found",
          },
        },
        { status: 404 },
      );
    }

    // Get available cells for analysis
    const availableCells = await getAvailableCells(gameId, userId);
    logger.debug("Available cells for analysis", {
      gameId,
      submissionId,
      count: availableCells.length,
    });

    if (availableCells.length === 0) {
      logger.debug("No available cells, all already opened", {
        gameId,
        userId,
      });
      // No cells available - all are already open
      const analysis: AnalysisResult = {
        matchedCellId: null,
        confidence: 0,
        critique_ja: "すべてのセルが開かれています。分析は不要です。",
        critique_en: "All cells are already opened. No analysis needed.",
        acceptanceStatus: AcceptanceStatus.NO_MATCH,
      };

      return NextResponse.json({
        success: true,
        data: analysis,
      });
    }

    // Get the generative model
    const model = genAI.models.generateContent;

    // Generate analysis prompt
    const prompt = getAnalysisPrompt(availableCells, game.theme);

    // Fetch image as base64
    const imageBase64 = await fetchImageAsBase64(imageUrl);

    // Analyze image with Gemini using structured output
    const result = await model({
      model: GEMINI_IMAGE_MODEL,
      contents: [
        prompt,
        {
          inlineData: {
            data: imageBase64,
            mimeType: "image/jpeg",
          },
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema,
        thinkingConfig: GEMINI_THINKING_CONFIG,
      },
    });

    const text = result.text || "";

    if (!text) {
      throw new Error("Empty response from AI");
    }

    // Parse structured response
    const analysisData = JSON.parse(text);

    // Validate response with Zod
    const parsedAnalysis = analysisResultSchema.parse(analysisData);

    // Resolve matchedCellId (fallback if AI returned subject name instead of cell ID)
    const resolvedCellId = resolveCellId(
      parsedAnalysis.matchedCellId,
      availableCells,
    );

    const analysis = {
      ...parsedAnalysis,
      matchedCellId: resolvedCellId,
    };

    logger.debug("Analysis completed", {
      gameId,
      submissionId,
      matchedCellId: analysis.matchedCellId,
      confidence: analysis.confidence,
      acceptanceStatus: analysis.acceptanceStatus,
      confidenceThreshold: game.confidenceThreshold,
      meetsThreshold: game.confidenceThreshold <= analysis.confidence,
    });

    return NextResponse.json({
      success: true,
      data: analysis,
    });
  } catch (error) {
    logger.error("Failed to analyze image", { error });
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "ANALYSIS_FAILED",
          message: "Failed to analyze image",
          details: error instanceof Error ? error.message : "Unknown error",
        },
      },
      { status: 500 },
    );
  }
}
