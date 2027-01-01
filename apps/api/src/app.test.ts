import { describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "./app";

describe("API cache policy", () => {
  it("does not cache or generate validators for API responses", async () => {
    const response = await request(app).get("/api/health");

    expect(response.headers["cache-control"]).toBe("no-store");
    expect(response.headers.etag).toBeUndefined();
  });
});
