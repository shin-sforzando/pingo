import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// isDebugEnabled is fixed at module load, so each test imports a fresh copy
async function loadLogger() {
  vi.resetModules();
  const { logger } = await import("./logger");
  return logger;
}

describe("logger", () => {
  beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  describe("outside production", () => {
    beforeEach(() => {
      vi.stubEnv("NODE_ENV", "development");
    });

    it("writes debug messages through console.log", async () => {
      const logger = await loadLogger();
      logger.debug("debug message", { gameId: "ABC123" });
      expect(console.log).toHaveBeenCalledWith("debug message", {
        gameId: "ABC123",
      });
    });

    it("omits the context argument when none is given", async () => {
      const logger = await loadLogger();
      logger.info("bare message");
      expect(console.info).toHaveBeenCalledWith("bare message");
    });

    it("routes each level to the matching console method", async () => {
      const logger = await loadLogger();
      const error = new Error("boom");
      logger.info("info message");
      logger.warn("warn message", { userId: "01J9Z8Y7X6W5V4T3S2R1Q0P9A1" });
      logger.error("error message", { error });

      expect(console.info).toHaveBeenCalledWith("info message");
      expect(console.warn).toHaveBeenCalledWith("warn message", {
        userId: "01J9Z8Y7X6W5V4T3S2R1Q0P9A1",
      });
      expect(console.error).toHaveBeenCalledWith("error message", { error });
    });
  });

  describe("in production", () => {
    beforeEach(() => {
      vi.stubEnv("NODE_ENV", "production");
    });

    it("suppresses debug messages", async () => {
      const logger = await loadLogger();
      logger.debug("debug message");
      expect(console.log).not.toHaveBeenCalled();
    });

    it("still writes info, warn and error messages", async () => {
      const logger = await loadLogger();
      logger.info("info message");
      logger.warn("warn message");
      logger.error("error message");

      expect(console.info).toHaveBeenCalledWith("info message");
      expect(console.warn).toHaveBeenCalledWith("warn message");
      expect(console.error).toHaveBeenCalledWith("error message");
    });
  });
});
