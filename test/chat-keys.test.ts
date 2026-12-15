import { describe, expect, it } from "vitest";
import { CHAT_LISTING, CHAT_MESSAGE } from "../src/shared/chat-keys";

describe("chat keys", () => {
  it("uses room 0 (the lobby) by default", () => {
    expect(CHAT_MESSAGE()).toBe("chat:0:message");
    expect(CHAT_LISTING()).toBe("chat:0:listing");
  });

  it("scopes keys to a room id", () => {
    expect(CHAT_MESSAGE(7)).toBe("chat:7:message");
    expect(CHAT_LISTING(7)).toBe("chat:7:listing");
  });
});
