import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";
import { beforeAll, describe, expect, it } from "vitest";
import { AUTH_ISSUER, verifyAccessToken } from "./auth";

// A stand-in for Supabase: our own signing key, and a pass factory.
let keys: ReturnType<typeof createLocalJWKSet>;
let sign: (
  claims: Record<string, unknown>,
  opts?: { issuer?: string; exp?: string },
) => Promise<string>;
let otherKeySign: typeof sign;

beforeAll(async () => {
  const real = await generateKeyPair("ES256");
  const other = await generateKeyPair("ES256");
  const jwk = { ...(await exportJWK(real.publicKey)), kid: "k1", alg: "ES256" };
  keys = createLocalJWKSet({ keys: [jwk] });
  const make =
    (key: CryptoKey) =>
    (
      claims: Record<string, unknown>,
      opts: { issuer?: string; exp?: string } = {},
    ) =>
      new SignJWT(claims)
        .setProtectedHeader({ alg: "ES256", kid: "k1" })
        .setIssuer(opts.issuer ?? AUTH_ISSUER)
        .setSubject("user-1")
        .setIssuedAt()
        .setExpirationTime(opts.exp ?? "1h")
        .sign(key);
  sign = make(real.privateKey);
  otherKeySign = make(other.privateKey);
});

const oauthClaims = {
  role: "authenticated",
  client_id: "claude",
  scope: "email",
};

describe("verifyAccessToken", () => {
  it("accepts a valid OAuth pass and says whose it is", async () => {
    const info = await verifyAccessToken(await sign(oauthClaims), keys);
    expect(info?.clientId).toBe("claude");
    expect(info?.extra).toEqual({ userId: "user-1" });
  });

  it("refuses a missing pass", async () => {
    expect(await verifyAccessToken(undefined, keys)).toBeUndefined();
  });

  it("refuses passes signed by someone else, expired, or from another issuer", async () => {
    expect(
      await verifyAccessToken(await otherKeySign(oauthClaims), keys),
    ).toBeUndefined();
    expect(
      await verifyAccessToken(await sign(oauthClaims, { exp: "-1m" }), keys),
    ).toBeUndefined();
    expect(
      await verifyAccessToken(
        await sign(oauthClaims, { issuer: "https://evil.example/auth/v1" }),
        keys,
      ),
    ).toBeUndefined();
    expect(await verifyAccessToken("not-a-token", keys)).toBeUndefined();
  });

  it("refuses web-app session passes and anonymous ones", async () => {
    expect(
      await verifyAccessToken(await sign({ role: "authenticated" }), keys),
    ).toBeUndefined();
    expect(
      await verifyAccessToken(
        await sign({ role: "anon", client_id: "claude" }),
        keys,
      ),
    ).toBeUndefined();
  });
});
