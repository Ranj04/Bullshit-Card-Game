// @vitest-environment happy-dom

import { describe, expect, it } from "vitest";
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
