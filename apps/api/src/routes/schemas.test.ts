import { describe, expect, it } from "vitest";
import {
  issueCreateSchema,
  issueListQuerySchema,
  issueUpdateSchema,
  paginationSchema,
  projectLabelSchema,
  savedIssueFilterCreateSchema,
  toLikeSearchPattern
} from "./schemas";

describe("API query validation", () => {
  it("uses documented pagination defaults and caps page size", () => {
    expect(paginationSchema.parse({})).toEqual({ page: 1, pageSize: 20 });
    expect(paginationSchema.safeParse({ page: "0" }).success).toBe(false);
    expect(paginationSchema.safeParse({ pageSize: "101" }).success).toBe(false);
  });

  it("rejects unsupported filters, sorting, and oversized search terms", () => {
    expect(issueListQuerySchema.safeParse({ status: "Blocked" }).success).toBe(false);
    expect(issueListQuerySchema.safeParse({ sortBy: "password" }).success).toBe(false);
    expect(issueListQuerySchema.safeParse({ search: "x".repeat(201) }).success).toBe(false);
  });

  it("accepts supported search and order options", () => {
    expect(issueListQuerySchema.parse({
      search: "checkout",
      priority: "Critical",
      sortBy: "updatedAt",
      sortDirection: "asc"
    })).toMatchObject({
      page: 1,
      pageSize: 20,
      sortBy: "updatedAt",
      sortDirection: "asc"
    });
  });

  it("treats SQL LIKE metacharacters as literal search text", () => {
    expect(toLikeSearchPattern("100%_")).toBe("%100\\%\\_%");
  });

  it("accepts optional bug-report details, trims them, and supports clearing them", () => {
    const details = {
      reproductionSteps: "  Sign in, then submit the form.  ",
      expectedBehavior: "  The issue should be saved.  ",
      actualBehavior: "  The page displays an error.  ",
      environment: "  Staging  ",
      browser: "  Firefox  ",
      appVersion: "  1.2.3  "
    };
    expect(issueCreateSchema.parse({
      title: "A valid issue",
      description: "A sufficiently long issue description.",
      priority: "Medium",
      ...details
    })).toMatchObject({
      reproductionSteps: "Sign in, then submit the form.",
      expectedBehavior: "The issue should be saved.",
      actualBehavior: "The page displays an error.",
      environment: "Staging",
      browser: "Firefox",
      appVersion: "1.2.3"
    });
    expect(issueUpdateSchema.parse({ expectedBehavior: "  " })).toEqual({ expectedBehavior: null });
    expect(issueUpdateSchema.parse({ browser: null })).toEqual({ browser: null });
  });

  it("rejects bug-report details beyond their documented limits", () => {
    const limits = {
      reproductionSteps: 5000,
      expectedBehavior: 2000,
      actualBehavior: 2000,
      environment: 1000,
      browser: 100,
      appVersion: 100
    } as const;
    for (const [field, maxLength] of Object.entries(limits)) {
      expect(issueCreateSchema.safeParse({
        title: "A valid issue",
        description: "A sufficiently long issue description.",
        priority: "Medium",
        [field]: "x".repeat(maxLength + 1)
      }).success, field).toBe(false);
    }
  });

  it("accepts optional resolution metadata and validates bounded unique labels", () => {
    const request = {
      title: "Resolved issue metadata",
      description: "A sufficiently long issue description.",
      priority: "High",
      resolutionReason: "Fixed in the checkout validation path.",
      fixedVersion: "3.2.1",
      labels: ["regression", "checkout"]
    };
    expect(issueCreateSchema.parse(request)).toMatchObject({
      resolutionReason: "Fixed in the checkout validation path.",
      fixedVersion: "3.2.1",
      labels: ["regression", "checkout"]
    });
    expect(issueUpdateSchema.parse({ resolutionReason: "  ", fixedVersion: null })).toEqual({
      resolutionReason: null,
      fixedVersion: null
    });
    expect(issueUpdateSchema.safeParse({ labels: ["UI", "ui"] }).success).toBe(false);
    expect(issueUpdateSchema.safeParse({ labels: Array.from({ length: 11 }, (_, index) => `label-${index}`) }).success).toBe(false);
    expect(issueListQuerySchema.safeParse({ label: "x".repeat(51) }).success).toBe(false);
  });

  it("validates saved issue filters and project label names", () => {
    expect(projectLabelSchema.parse({ name: "  regression  " })).toEqual({ name: "regression" });
    expect(projectLabelSchema.safeParse({ name: "x".repeat(51) }).success).toBe(false);
    expect(savedIssueFilterCreateSchema.parse({
      name: "  Unassigned high priority  ",
      filters: { priority: "High", assigneeId: 2, sortBy: "updatedAt" }
    })).toEqual({
      name: "Unassigned high priority",
      filters: { priority: "High", assigneeId: 2, sortBy: "updatedAt" }
    });
    expect(savedIssueFilterCreateSchema.safeParse({
      name: "Invalid",
      filters: { status: "Blocked" }
    }).success).toBe(false);
    expect(savedIssueFilterCreateSchema.safeParse({
      name: "x".repeat(81),
      filters: {}
    }).success).toBe(false);
  });
});
