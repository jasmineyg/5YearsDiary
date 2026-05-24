import { describe, expect, it } from "vitest";
import { parseInviteCode } from "../lib/invites";

describe("parseInviteCode", () => {
  it("returns an empty string for blank input", () => {
    expect(parseInviteCode("   ")).toBe("");
  });

  it("accepts raw invite codes", () => {
    expect(parseInviteCode("abc123")).toBe("abc123");
  });

  it("accepts relative invite paths", () => {
    expect(parseInviteCode("/invite/abc123")).toBe("abc123");
    expect(parseInviteCode("invite/abc123")).toBe("abc123");
  });

  it("extracts the code from full invite links", () => {
    expect(parseInviteCode("https://example.com/invite/abc123")).toBe("abc123");
  });
});
