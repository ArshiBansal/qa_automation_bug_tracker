import { z } from "zod";
import { isValidDateOnly } from "../rules/date";
import { allowedStatuses } from "../rules/status";

export const allowedPriorities = ["Low", "Medium", "High", "Critical"] as const;
const databaseIdSchema = z.coerce.number().int().min(1).max(2147483647);
const optionalText = (maxLength: number) =>
  z.string().trim().max(maxLength).transform((value) => value || null).nullable().optional();
const issueLabelsSchema = z.array(z.string().trim().min(1).max(50))
  .max(10)
  .refine((labels) => new Set(labels.map((label) => label.toLowerCase())).size === labels.length, {
    message: "Labels must be unique."
  });
export const issueIdSchema = databaseIdSchema;
export const projectIdSchema = issueIdSchema;

export const issueCreateSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(5000),
  priority: z.enum(allowedPriorities),
  severity: z.enum(allowedPriorities).optional(),
  assigneeId: z.number().int().min(1).max(2147483647).nullable().optional(),
  dueDate: z.string().refine(isValidDateOnly, "Must be a valid calendar date.").nullable().optional(),
  reproductionSteps: optionalText(5000),
  expectedBehavior: optionalText(2000),
  actualBehavior: optionalText(2000),
  environment: optionalText(1000),
  browser: optionalText(100),
  appVersion: optionalText(100),
  resolutionReason: optionalText(500),
  fixedVersion: optionalText(100),
  labels: issueLabelsSchema.optional()
});

export const issueUpdateSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().min(10).max(5000).optional(),
  priority: z.enum(allowedPriorities).optional(),
  severity: z.enum(allowedPriorities).nullable().optional(),
  assigneeId: z.number().int().min(1).max(2147483647).nullable().optional(),
  dueDate: z.string().refine(isValidDateOnly, "Must be a valid calendar date.").nullable().optional(),
  reproductionSteps: optionalText(5000),
  expectedBehavior: optionalText(2000),
  actualBehavior: optionalText(2000),
  environment: optionalText(1000),
  browser: optionalText(100),
  appVersion: optionalText(100),
  resolutionReason: optionalText(500),
  fixedVersion: optionalText(100),
  labels: issueLabelsSchema.optional(),
  status: z.enum(allowedStatuses).optional()
}).refine((value) => Object.keys(value).length > 0, { message: "At least one field is required." });

export const paginationSchema = z.object({
  page: z.coerce.number().int().safe().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20)
});

export const issueListQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(200).optional(),
  status: z.enum(allowedStatuses).optional(),
  priority: z.enum(allowedPriorities).optional(),
  assigneeId: databaseIdSchema.optional(),
  label: z.string().trim().min(1).max(50).optional(),
  sortBy: z.enum(["createdAt", "updatedAt", "title", "priority"]).default("createdAt"),
  sortDirection: z.enum(["asc", "desc"]).default("desc")
});

export const projectLabelSchema = z.object({
  name: z.string().trim().min(1).max(50)
});

export const savedIssueFilterSchema = z.object({
  search: z.string().trim().max(200).optional(),
  status: z.enum(allowedStatuses).optional(),
  priority: z.enum(allowedPriorities).optional(),
  assigneeId: z.number().int().min(1).max(2147483647).optional(),
  label: z.string().trim().min(1).max(50).optional(),
  sortBy: z.enum(["createdAt", "updatedAt", "title", "priority"]).optional(),
  sortDirection: z.enum(["asc", "desc"]).optional()
});

export const savedIssueFilterCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  filters: savedIssueFilterSchema.default({})
});

export function parsePositiveId(value: string) {
  return databaseIdSchema.safeParse(value);
}

export function toLikeSearchPattern(search: string) {
  return `%${search.replace(/[\\%_]/g, "\\$&")}%`;
}
