import { describe, expect, it } from "vitest";
import { canTransition } from "./status";

describe("issue status transitions", () => {
  it("allows documented forward transitions", () => {
    expect(canTransition("Open", "In Progress")).toBe(true);
    expect(canTransition("In Progress", "Resolved")).toBe(true);
  });

  it("rejects unsupported transitions", () => {
    expect(canTransition("Open", "Resolved")).toBe(false);
    expect(canTransition("Closed", "Resolved")).toBe(false);
  });

  it("allows reopening closed issues", () => {
    expect(canTransition("Closed", "Open")).toBe(true);
  });
});
