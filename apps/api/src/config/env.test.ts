import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveJwtSecret } from "./env";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("JWT secret configuration", () => {
  it("fails closed in production when the secret is missing or the local default", () => {
    vi.stubEnv("JWT_SECRET", "ci-injected-secret");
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

  it("uses environment values when the secret argument is omitted", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("JWT_SECRET", "environment-production-secret");

    expect(resolveJwtSecret()).toBe("environment-production-secret");
    expect(resolveJwtSecret("production")).toBe("environment-production-secret");
  });
});
