import { describe, expect, it } from "vitest";
import { isTrustedRedirect } from "./consent";

describe("isTrustedRedirect", () => {
  it("allows only Claude's callbacks, exactly", () => {
    expect(isTrustedRedirect("https://claude.com/api/mcp/auth_callback")).toBe(
      true,
    );
    expect(
      isTrustedRedirect("https://claude.com/api/mcp/auth_callback?x=1"),
    ).toBe(false);
    expect(isTrustedRedirect("https://claude.ai/api/mcp/auth_callback")).toBe(
      true,
    );
    expect(
      isTrustedRedirect("https://claude.ai.evil.example/api/mcp/auth_callback"),
    ).toBe(false);
    expect(
      isTrustedRedirect("https://claude.ai/api/mcp/auth_callback/../x"),
    ).toBe(false);
    expect(isTrustedRedirect("http://claude.ai/api/mcp/auth_callback")).toBe(
      false,
    );
    expect(isTrustedRedirect(undefined)).toBe(false);
  });
});
