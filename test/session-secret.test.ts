import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("connect-pg-simple", () => ({
  default: () => class MockPgSession {},
}));

vi.mock("express-session", () => ({
  default: vi.fn(() => vi.fn()),
}));

vi.mock("../src/backend/db/connection", () => ({
  default: { $pool: {} },
}));

let resolveSessionSecret: (env: NodeJS.ProcessEnv) => string;

beforeAll(async () => {
  ({ resolveSessionSecret } = await import("../src/backend/config/session"));
});

describe("resolveSessionSecret", () => {
  it("throws in production when the secret is missing", () => {
    expect(() => resolveSessionSecret({ NODE_ENV: "production" })).toThrow(
      "SESSION_SECRET must be set",
    );
  });

  it("returns a random per-process value in development", () => {
    const first = resolveSessionSecret({ NODE_ENV: "development" });
    const second = resolveSessionSecret({ NODE_ENV: "development" });

    expect(first).toBeTruthy();
    expect(first).toBe(second);
  });

  it("returns a configured environment value", () => {
    expect(
      resolveSessionSecret({
        NODE_ENV: "production",
        SESSION_SECRET: "configured-secret",
      }),
    ).toBe("configured-secret");
  });
});
