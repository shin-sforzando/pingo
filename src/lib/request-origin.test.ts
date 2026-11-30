import { describe, expect, it } from "vitest";
import { resolveRequestOrigin } from "./request-origin";

const FALLBACK = "http://localhost:3000";

const resolve = (headers: Record<string, string>) =>
  resolveRequestOrigin(new Headers(headers), FALLBACK).href;

describe("resolveRequestOrigin", () => {
  it("prefers x-forwarded-host over host", () => {
    expect(
      resolve({
        "x-forwarded-host": "pingo.example.com",
        host: "internal:8080",
        "x-forwarded-proto": "https",
      }),
    ).toBe("https://pingo.example.com/");
  });

  it("uses host when there is no x-forwarded-host", () => {
    expect(
      resolve({ host: "localhost:3100", "x-forwarded-proto": "http" }),
    ).toBe("http://localhost:3100/");
  });

  it("falls back when no host header is present", () => {
    expect(resolve({})).toBe(`${FALLBACK}/`);
  });

  it("uses only the first value of comma-separated headers", () => {
    expect(
      resolve({
        "x-forwarded-host": "a.example.com, b.example.com",
        "x-forwarded-proto": "https,http",
      }),
    ).toBe("https://a.example.com/");
  });

  it("defaults to https when the proto is missing or not http", () => {
    expect(resolve({ host: "pingo.example.com" })).toBe(
      "https://pingo.example.com/",
    );
    expect(
      resolve({ host: "pingo.example.com", "x-forwarded-proto": "javascript" }),
    ).toBe("https://pingo.example.com/");
  });

  it("falls back instead of throwing on a malformed host", () => {
    expect(resolve({ host: "bad host/<>" })).toBe(`${FALLBACK}/`);
  });

  it("drops paths and credentials smuggled into the host", () => {
    expect(resolve({ host: "evil.example/path" })).toBe(
      "https://evil.example/",
    );
    expect(resolve({ host: "user@evil.example" })).toBe(
      "https://evil.example/",
    );
  });
});
