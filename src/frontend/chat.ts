import socketIo from "socket.io-client";
import type { ChatMessage } from "../shared/types";
import * as messageKeys from "../shared/chat-keys";
import { orderUniqueChatMessages } from "./lib/order-chat-messages";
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
  let isHistoryLoaded = false;
  let isSending = false;
  let bufferedMessages: ChatMessage[] = [];
  const renderedMessageIds = new Set<number>();

  const appendMessage = (chatMessage: ChatMessage) => {
    if (renderedMessageIds.has(chatMessage.id)) {
      return;
    }

    renderedMessageIds.add(chatMessage.id);

    // Clear placeholder on first message
    if (isFirstMessage) {
      listing.replaceChildren();
      isFirstMessage = false;
    }

    listing.appendChild(createMessageElement(document, chatMessage));
    listing.scrollTop = listing.scrollHeight;
  };

  socket.on(messageKeys.CHAT_MESSAGE(), (msg: ChatMessage) => {
    if (isHistoryLoaded) {
      appendMessage(msg);
    } else {
      bufferedMessages.push(msg);
    }
  });

  const loadHistory = async () => {
    let historyMessages: ChatMessage[] = [];

    try {
      const response = await fetch("/chat", { credentials: "include" });
      if (response.ok) {
        const data = (await response.json()) as { messages?: ChatMessage[] };
        historyMessages = data.messages ?? [];
      }
    } catch {
      // Buffered live messages are still rendered when history cannot be loaded.
    } finally {
      const initialMessages = orderUniqueChatMessages(
        historyMessages,
        bufferedMessages,
      );
      bufferedMessages = [];
      isHistoryLoaded = true;
      initialMessages.forEach(appendMessage);
    }
  };

  void loadHistory();

  const sendMessage = async () => {
    const message = messageText.value.trim();

    if (message.length === 0 || isSending) {
      return;
    }

    isSending = true;
    messageText.value = "";
    submitButton.disabled = true;

    try {
      const response = await fetch("/chat/", {
        method: "POST",
        body: JSON.stringify({ message }),
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok && messageText.value === "") {
        messageText.value = message;
      }
    } catch {
      if (messageText.value === "") {
        messageText.value = message;
      }
    } finally {
      isSending = false;
      submitButton.disabled = false;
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
