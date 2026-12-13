import { describe, expect, it } from "vitest";
import { resolveJwtSecret } from "./env";

describe("JWT secret configuration", () => {
  it("fails closed in production when the secret is missing or the local default", () => {
    expect(() => resolveJwtSecret("production", undefined)).toThrow(/JWT_SECRET/);
    expect(() =>
      resolveJwtSecret("production", "local-development-only-secret-change-me")
    ).toThrow(/JWT_SECRET/);
  });

  it("preserves the development fallback and accepts an explicit production secret", () => {
    expect(resolveJwtSecret("development", undefined)).toBe(
      "local-development-only-secret-change-me"
    );
    expect(resolveJwtSecret("production", "configured-production-secret")).toBe(
      "configured-production-secret"
    );
  });
});
