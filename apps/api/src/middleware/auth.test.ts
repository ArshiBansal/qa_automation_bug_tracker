import { describe, expect, it } from "vitest";
import jwt from "jsonwebtoken";
import { verifyUserClaims } from "./auth";

const secret = "unit-test-secret";

describe("verified JWT claims", () => {
  it("accepts a signed token with a supported user identity", () => {
    const token = jwt.sign({ id: 12, email: "member@example.test", role: "member" }, secret);

    expect(verifyUserClaims(token, secret)).toEqual({
      id: 12,
      email: "member@example.test",
      role: "member"
    });
  });

  it.each([
    { id: "12", email: "member@example.test", role: "member" },
    { id: 12, email: "member@example.test", role: "owner" },
    { id: 12, email: "not-an-email", role: "viewer" }
  ])("rejects malformed or unsupported signed claims", (claims) => {
    const token = jwt.sign(claims, secret);
    expect(verifyUserClaims(token, secret)).toBeUndefined();
  });

  it("rejects tokens signed with a different secret", () => {
    const token = jwt.sign({ id: 12, email: "member@example.test", role: "member" }, secret);
    expect(verifyUserClaims(token, "another-secret")).toBeUndefined();
  });

  it("rejects expired tokens", () => {
    const token = jwt.sign(
      { id: 12, email: "member@example.test", role: "member" },
      secret,
      { expiresIn: -1 }
    );
    expect(verifyUserClaims(token, secret)).toBeUndefined();
  });
});
