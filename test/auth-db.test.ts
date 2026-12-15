import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  oneOrNone: vi.fn(),
  compare: vi.fn(),
  hash: vi.fn(),
}));

vi.mock("../src/backend/db/connection", () => ({
  default: {
    one: vi.fn(),
    oneOrNone: mocks.oneOrNone,
  },
}));

vi.mock("bcrypt", () => ({
  default: {
    compare: mocks.compare,
    hash: mocks.hash,
  },
}));

import { login } from "../src/backend/db/auth";

describe("Auth.login", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects unknown users and incorrect passwords identically", async () => {
    mocks.oneOrNone.mockResolvedValueOnce(null);
    mocks.compare.mockResolvedValueOnce(false);
    const unknownUser = login("missing", "password");

    await expect(unknownUser).rejects.toThrow("Invalid username or password");

    mocks.oneOrNone.mockResolvedValueOnce({
      id: 1,
      username: "known",
      email: "known@example.com",
      password: "stored-hash",
      created_at: new Date(),
    });
    mocks.compare.mockResolvedValueOnce(false);
    const wrongPassword = login("known", "wrong-password");

    await expect(wrongPassword).rejects.toThrow("Invalid username or password");
    expect(mocks.compare).toHaveBeenCalledTimes(2);
  });
});
