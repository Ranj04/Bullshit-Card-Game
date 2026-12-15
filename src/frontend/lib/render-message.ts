import type { ChatMessage } from "../../shared/types";

type RenderableMessage = Pick<
  ChatMessage,
  "username" | "message" | "created_at"
>;

export const createMessageElement = (
  doc: Document,
  chatMessage: RenderableMessage,
): HTMLDivElement => {
  const messageDiv = doc.createElement("div");
  messageDiv.className = "chat-message";

  const content = doc.createElement("div");
  content.className = "chat-message-content";

  const author = doc.createElement("div");
  author.className = "chat-message-author";
  author.textContent = chatMessage.username;

  const message = doc.createElement("span");
  message.textContent = chatMessage.message;

  const time = doc.createElement("span");
  time.textContent = new Date(chatMessage.created_at).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  time.style.fontSize = "0.75rem";
  time.style.color = "var(--color-gray-500)";
  time.style.marginLeft = "0.5rem";

  content.append(author, message, time);
  messageDiv.appendChild(content);

  return messageDiv;
};
