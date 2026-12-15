// @vitest-environment happy-dom

import { describe, expect, it } from "vitest";
import { orderUniqueChatMessages } from "../src/frontend/lib/order-chat-messages";
import { createMessageElement } from "../src/frontend/lib/render-message";

describe("createMessageElement", () => {
  it("renders user-controlled markup as text", () => {
    const attack = "<img src=x onerror=alert(1)>";
    const element = createMessageElement(document, {
      username: attack,
      message: attack,
      created_at: new Date("2026-01-01T12:00:00Z"),
    });

    expect(element.textContent).toContain(attack);
    expect(element.querySelector("img")).toBeNull();
    expect(element.querySelector(".chat-message-author")?.textContent).toBe(
      attack,
    );
  });
});

describe("orderUniqueChatMessages", () => {
  const message = (id: number, createdAt: string) => ({
    id,
    user_id: id,
    username: `user-${id}`,
    message: `message-${id}`,
    created_at: new Date(createdAt),
  });

  it("combines history and buffered messages chronologically without duplicate ids", () => {
    const duplicateFromSocket = {
      ...message(2, "2026-01-01T12:02:00Z"),
      message: "socket duplicate",
    };
    const result = orderUniqueChatMessages(
      [message(2, "2026-01-01T12:02:00Z"), message(1, "2026-01-01T12:01:00Z")],
      [message(3, "2026-01-01T12:03:00Z"), duplicateFromSocket],
    );

    expect(result.map(({ id }) => id)).toEqual([1, 2, 3]);
    expect(result[1]?.message).toBe("message-2");
  });

  it("uses the id to order messages with the same timestamp", () => {
    const timestamp = "2026-01-01T12:00:00Z";

    expect(
      orderUniqueChatMessages(
        [],
        [message(5, timestamp), message(4, timestamp)],
      ).map(({ id }) => id),
    ).toEqual([4, 5]);
  });
});
