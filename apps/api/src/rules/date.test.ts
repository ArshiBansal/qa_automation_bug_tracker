import { describe, expect, it } from "vitest";
import { isValidDateOnly } from "./date";

describe("date-only validation", () => {
  it("accepts valid calendar dates, including leap days", () => {
    expect(isValidDateOnly("2024-02-29")).toBe(true);
    expect(isValidDateOnly("2025-12-31")).toBe(true);
  });

  it("rejects impossible dates and malformed values", () => {
    expect(isValidDateOnly("2025-02-29")).toBe(false);
    expect(isValidDateOnly("2024-13-01")).toBe(false);
    expect(isValidDateOnly("2024-04-31")).toBe(false);
    expect(isValidDateOnly("0000-01-01")).toBe(false);
    expect(isValidDateOnly("2024/01/01")).toBe(false);
  });
});
