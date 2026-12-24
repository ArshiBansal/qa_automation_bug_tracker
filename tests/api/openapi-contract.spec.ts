import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { uniqueTestName } from "../helpers/seeded-data";

interface Schema {
  type?: string | string[];
  properties?: Record<string, Schema>;
  required?: string[];
  items?: Schema;
  $ref?: string;
  allOf?: Schema[];
  oneOf?: Schema[];
  enum?: unknown[];
  const?: unknown;
  format?: string;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  uniqueItems?: boolean;
  minimum?: number;
  maximum?: number;
  minProperties?: number;
  maxProperties?: number;
}

interface Contract {
  openapi: string;
  paths: Record<string, Record<string, {
    requestBody?: { content?: { "application/json"?: { schema?: Schema } } };
    responses?: Record<string, {
      $ref?: string;
      content?: { "application/json"?: { schema?: Schema } };
    }>;
  }>>;
  components: {
    schemas: Record<string, Schema>;
    responses: Record<string, { content?: { "application/json"?: { schema?: Schema } } }>;
  };
}

const require = createRequire(path.resolve(process.cwd(), "package.json"));
const yaml = require("js-yaml") as { load(source: string): unknown };

async function loadContract(): Promise<Contract> {
  const source = await readFile(path.resolve(process.cwd(), "apps/api/openapi.yaml"), "utf8");
  return yaml.load(source) as Contract;
}

function matchesSchema(value: unknown, schema: Schema, contract: Contract): boolean {
  if (schema.$ref) {
    const schemaName = schema.$ref.split("/").pop();
    const referenced = schemaName ? contract.components.schemas[schemaName] : undefined;
    return referenced ? matchesSchema(value, referenced, contract) : false;
  }
  if (schema.allOf && !schema.allOf.every((part) => matchesSchema(value, part, contract))) return false;
  if (schema.oneOf && schema.oneOf.filter((part) => matchesSchema(value, part, contract)).length !== 1) return false;
  if (schema.const !== undefined && value !== schema.const) return false;
  if (schema.enum && !schema.enum.includes(value)) return false;

  const types = schema.type ? (Array.isArray(schema.type) ? schema.type : [schema.type]) : [];
  const actualType = value === null
    ? "null"
    : Array.isArray(value)
      ? "array"
      : typeof value === "number" && Number.isInteger(value)
        ? "integer"
        : typeof value;
  if (types.length && !types.includes(actualType) && !(actualType === "integer" && types.includes("number"))) return false;
  if (typeof value === "string") {
    if (schema.minLength !== undefined && value.length < schema.minLength) return false;
    if (schema.maxLength !== undefined && value.length > schema.maxLength) return false;
    if (schema.format === "date-time" && Number.isNaN(Date.parse(value))) return false;
    if (schema.format === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    if (schema.format === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) return false;
  }
  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) return false;
    if (schema.maximum !== undefined && value > schema.maximum) return false;
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) return false;
    if (schema.maxItems !== undefined && value.length > schema.maxItems) return false;
    if (schema.uniqueItems && new Set(value).size !== value.length) return false;
    if (schema.items && !value.every((item) => matchesSchema(item, schema.items!, contract))) return false;
  }
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    const objectValue = value as Record<string, unknown>;
    if (schema.required?.some((key) => !(key in objectValue))) return false;
    if (schema.minProperties !== undefined && Object.keys(objectValue).length < schema.minProperties) return false;
    if (schema.maxProperties !== undefined && Object.keys(objectValue).length > schema.maxProperties) return false;
    if (schema.properties && Object.entries(schema.properties).some(
      ([key, propertySchema]) => key in objectValue && !matchesSchema(objectValue[key], propertySchema, contract)
    )) return false;
  }
  return true;
}

function operationSchema(
  contract: Contract,
  pathName: string,
  method: string,
  direction: "requestBody" | "response",
  statusCode?: number
) {
  const operation = contract.paths[pathName]?.[method];
  if (!operation) throw new Error(`Missing OpenAPI operation: ${method.toUpperCase()} ${pathName}`);
  const response = operation.responses?.[String(statusCode)];
  const responseName = "$ref" in (response ?? {}) ? response?.$ref?.split("/").pop() : undefined;
  const resolvedResponse = responseName ? contract.components.responses[responseName] : response;
  const schema = direction === "requestBody"
    ? operation.requestBody?.content?.["application/json"]?.schema
    : resolvedResponse?.content?.["application/json"]?.schema;
  if (!schema) throw new Error(`Missing OpenAPI ${direction} schema for ${method.toUpperCase()} ${pathName}`);
  return schema;
}

function expectContractBody(contract: Contract, value: unknown, schema: Schema) {
  expect(matchesSchema(value, schema, contract)).toBe(true);
}

test("API request and response bodies follow the published OpenAPI schemas", async ({ request }) => {
  const contract = await loadContract();
  expect(contract.openapi).toBe("3.1.0");
  const loginResponse = await request.post("/api/auth/login", {
    data: { email: "admin@example.test", password: "ChangeMe123!" }
  });
  expect(loginResponse.status()).toBe(200);
  const loginBody = await loginResponse.json();
  expectContractBody(contract, loginBody, operationSchema(contract, "/api/auth/login", "post", "response", 200));

  const projectPath = "/api/projects";
  const projectBody = { name: uniqueTestName("Contract project"), description: "OpenAPI API contract fixture." };
  expectContractBody(contract, projectBody, operationSchema(contract, projectPath, "post", "requestBody"));
  const projectResponse = await request.post(projectPath, {
    headers: { Authorization: `Bearer ${loginBody.token}` },
    data: projectBody
  });
  expect(projectResponse.status()).toBe(201);
  const project = await projectResponse.json();
  expectContractBody(contract, project, operationSchema(contract, projectPath, "post", "response", 201));

  const issuePath = "/api/projects/{projectId}/issues";
  const issueBody = {
    title: "Contract-checked triage issue",
    description: "Issue response and request schema are checked against OpenAPI.",
    priority: "High",
    resolutionReason: "Fixed by hardening input validation.",
    fixedVersion: "4.0.0"
  };
  expectContractBody(contract, issueBody, operationSchema(contract, issuePath, "post", "requestBody"));
  const issueResponse = await request.post(`/api/projects/${project.id}/issues`, {
    headers: { Authorization: `Bearer ${loginBody.token}` },
    data: issueBody
  });
  expect(issueResponse.status()).toBe(201);
  const issue = await issueResponse.json();
  expectContractBody(contract, issue, operationSchema(contract, issuePath, "post", "response", 201));

  const listPath = "/api/projects/{projectId}/issues";
  const issueListResponse = await request.get(`/api/projects/${project.id}/issues`, {
    headers: { Authorization: `Bearer ${loginBody.token}` }
  });
  expect(issueListResponse.status()).toBe(200);
  expectContractBody(
    contract,
    await issueListResponse.json(),
    operationSchema(contract, listPath, "get", "response", 200)
  );

  const invalidBody = { ...issueBody, resolutionReason: "x".repeat(501) };
  expect(matchesSchema(
    invalidBody,
    operationSchema(contract, issuePath, "post", "requestBody"),
    contract
  )).toBe(false);
  const rejected = await request.post(`/api/projects/${project.id}/issues`, {
    headers: { Authorization: `Bearer ${loginBody.token}` },
    data: invalidBody
  });
  expect(rejected.status()).toBe(400);
  expectContractBody(
    contract,
    await rejected.json(),
    operationSchema(contract, "/api/projects/{projectId}/issues", "post", "response", 400)
  );
});
