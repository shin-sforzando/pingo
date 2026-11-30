import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ImageRejectedError } from "@/types/errors";
import type { ImageSubmissionData, ProcessedImage } from "@/types/schema";
import { submitImage } from "./image-upload";

const GAME_ID = "ABC123";

const submissionData: ImageSubmissionData = {
  gameId: GAME_ID,
  fileName: "photo.jpg",
  contentType: "image/jpeg",
  processedSize: 3,
  originalDimensions: { width: 10, height: 10 },
} as ImageSubmissionData;

// submitImage only reads the blob; the other fields belong to the UI
const processedImage = {
  blob: new Blob(["abc"], { type: "image/jpeg" }),
} as ProcessedImage;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const analysis = {
  matchedCellId: "cell_0",
  confidence: 0.9,
  critique_ja: "赤い自転車が写っています。",
  critique_en: "A red bicycle is visible.",
  acceptanceStatus: "accepted",
};

/**
 * Route fetch by URL. The check response is held until released, so a test
 * can observe what has been requested while the check is still in flight.
 */
function mockFetch(checkBody: unknown) {
  let releaseCheck: () => void = () => {};
  const checkGate = new Promise<void>((resolve) => {
    releaseCheck = resolve;
  });

  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url === "/api/image/getUploadUrl") {
      return json({
        signedUrl: "https://storage.example/upload",
        filePath: "games/ABC123/photo.jpg",
        submissionId: "sub_1",
      });
    }
    if (url === "https://storage.example/upload") return new Response(null);
    if (url === "/api/image/check") {
      await checkGate;
      return json({ data: checkBody });
    }
    if (url === `/api/game/${GAME_ID}/submission/analyze`) {
      return json({ data: analysis });
    }
    if (url === `/api/game/${GAME_ID}/submission`) {
      return json({
        data: {
          newlyCompletedLines: 0,
          totalCompletedLines: 0,
          requiredBingoLines: 1,
        },
      });
    }
    throw new Error(`Unexpected fetch: ${url}`);
  });

  vi.stubGlobal("fetch", fetchMock);
  const calledUrls = () => fetchMock.mock.calls.map(([input]) => String(input));
  return { releaseCheck, calledUrls };
}

describe("submitImage", () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts the analysis without waiting for the appropriateness check", async () => {
    const { releaseCheck, calledUrls } = mockFetch({ appropriate: true });

    const result = submitImage(processedImage, submissionData, "token");

    // Both Gemini-backed requests must be in flight while the check is held
    await vi.waitFor(() => {
      expect(calledUrls()).toContain("/api/image/check");
      expect(calledUrls()).toContain(`/api/game/${GAME_ID}/submission/analyze`);
    });
    expect(calledUrls()).not.toContain(`/api/game/${GAME_ID}/submission`);

    releaseCheck();
    await expect(result).resolves.toMatchObject({
      matchedCellId: "cell_0",
      acceptanceStatus: "accepted",
    });
    expect(calledUrls()).toContain(`/api/game/${GAME_ID}/submission`);
  });

  it("discards the analysis and records nothing when the image is rejected", async () => {
    const { releaseCheck, calledUrls } = mockFetch({
      appropriate: false,
      reason: "Not suitable",
    });

    const result = submitImage(processedImage, submissionData, "token");
    releaseCheck();

    await expect(result).rejects.toBeInstanceOf(ImageRejectedError);
    expect(calledUrls()).not.toContain(`/api/game/${GAME_ID}/submission`);
  });
});
