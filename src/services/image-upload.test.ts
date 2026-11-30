import { afterEach, describe, expect, it, vi } from "vitest";
import { GeminiAnalysisError, ImageRejectedError } from "@/types/errors";
import type { ImageSubmissionData, ProcessedImage } from "@/types/schema";
import { submitImage } from "./image-upload";

const GAME_ID = "ABC123";
const SUBMISSION_URL = `/api/game/${GAME_ID}/submission`;
const ANALYZE_URL = `/api/game/${GAME_ID}/submission/analyze`;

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
function mockFetch({
  check = () => json({ data: { appropriate: true } }),
  analyze = () => json({ data: analysis }),
}: {
  check?: () => Response;
  analyze?: () => Response | Promise<Response>;
} = {}) {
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
      return check();
    }
    if (url === ANALYZE_URL) return analyze();
    if (url === SUBMISSION_URL) {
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

  // Wrapped in an async function so callers get a fresh promise: vi.fn
  // attaches handlers to the promises it returns (to record settled results),
  // which would hide an unhandled rejection from the leak test
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => fetchMock(input));
  const calledUrls = () => fetchMock.mock.calls.map(([input]) => String(input));
  return { releaseCheck, calledUrls };
}

describe("submitImage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts the analysis without waiting for the appropriateness check", async () => {
    const { releaseCheck, calledUrls } = mockFetch();

    const result = submitImage(processedImage, submissionData, "token");

    // Both Gemini-backed requests must be in flight while the check is held
    await vi.waitFor(() => {
      expect(calledUrls()).toContain("/api/image/check");
      expect(calledUrls()).toContain(ANALYZE_URL);
    });
    expect(calledUrls()).not.toContain(SUBMISSION_URL);

    releaseCheck();
    await expect(result).resolves.toMatchObject({
      matchedCellId: "cell_0",
      acceptanceStatus: "accepted",
    });
    expect(calledUrls()).toContain(SUBMISSION_URL);
  });

  it("discards the analysis and records nothing when the image is rejected", async () => {
    const { releaseCheck, calledUrls } = mockFetch({
      check: () =>
        json({ data: { appropriate: false, reason: "Not suitable" } }),
    });

    const result = submitImage(processedImage, submissionData, "token");
    releaseCheck();

    await expect(result).rejects.toBeInstanceOf(ImageRejectedError);
    expect(calledUrls()).not.toContain(SUBMISSION_URL);
  });

  it("records nothing when the check itself fails", async () => {
    const { releaseCheck, calledUrls } = mockFetch({
      check: () => json({ error: { message: "Gemini API error" } }, 500),
    });

    const result = submitImage(processedImage, submissionData, "token");
    releaseCheck();

    await expect(result).rejects.toBeInstanceOf(GeminiAnalysisError);
    expect(calledUrls()).not.toContain(SUBMISSION_URL);
  });

  it("reports an analysis that failed while the check was still pending", async () => {
    const { releaseCheck, calledUrls } = mockFetch({
      analyze: () => json({ error: { message: "Rate limit exceeded" } }, 429),
    });

    const result = submitImage(processedImage, submissionData, "token");
    // Let the analysis fail first, then pass the check
    await vi.waitFor(() => expect(calledUrls()).toContain(ANALYZE_URL));
    releaseCheck();

    await expect(result).rejects.toMatchObject({
      name: "GeminiAnalysisError",
      errorType: "rate_limit",
    });
    expect(calledUrls()).not.toContain(SUBMISSION_URL);
  });

  it("does not leak an unhandled rejection when the check fails first", async () => {
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    try {
      const { releaseCheck } = mockFetch({
        check: () => json({ error: { message: "Internal error" } }, 500),
        analyze: () => Promise.reject(new TypeError("Failed to fetch")),
      });

      const result = submitImage(processedImage, submissionData, "token");
      releaseCheck();
      await expect(result).rejects.toBeInstanceOf(GeminiAnalysisError);

      // Unhandled rejections are reported after the microtask queue drains
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off("unhandledRejection", unhandled);
    }
  });
});
