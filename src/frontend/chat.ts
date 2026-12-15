import socketIo from "socket.io-client";
import type { ChatMessage } from "../shared/types";
import * as messageKeys from "../shared/chat-keys";
import { createMessageElement } from "./lib/render-message";

const socket = socketIo();
const listing = document.querySelector<HTMLDivElement>("#message-listing");
const messageText = document.querySelector<HTMLInputElement>(
  "#messsage-submit input",
);
const submitButton = document.querySelector<HTMLButtonElement>(
  "#messsage-submit button",
);

// Guard clause - exit if elements don't exist (e.g., on pages without chat)
if (!listing || !messageText || !submitButton) {
  // Chat elements not found on this page
} else {
  let isFirstMessage = true;

  const appendMessage = (chatMessage: ChatMessage) => {
    // Clear placeholder on first message
    if (isFirstMessage) {
      listing.replaceChildren();
      isFirstMessage = false;
    }

    listing.appendChild(createMessageElement(document, chatMessage));
    listing.scrollTop = listing.scrollHeight;
  };

  socket.on(messageKeys.CHAT_MESSAGE(), (msg: ChatMessage) => {
    appendMessage(msg);
  });

  void fetch("/chat", { credentials: "include" })
    .then((response) => (response.ok ? response.json() : null))
    .then((data: { messages?: ChatMessage[] } | null) => {
      data?.messages?.forEach(appendMessage);
    })
    .catch(() => undefined);

  const sendMessage = async () => {
    const message = messageText.value.trim();

    if (message.length > 0) {
      try {
        const response = await fetch("/chat/", {
          method: "POST",
          body: JSON.stringify({ message }),
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        });

        if (response.ok) {
          messageText.value = "";
        }
      } catch {
        // Keep the message available for retry when the request fails.
      }
    }
  };

  submitButton.addEventListener("click", (event) => {
    event.preventDefault();
    void sendMessage();
  });

  messageText.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void sendMessage();
    }
  });
}
