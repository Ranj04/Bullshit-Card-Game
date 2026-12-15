import type { ChatMessage } from "../../shared/types";

export const orderUniqueChatMessages = (
  historyMessages: readonly ChatMessage[],
  bufferedMessages: readonly ChatMessage[],
): ChatMessage[] => {
  const messagesById = new Map<number, ChatMessage>();

  for (const message of [...historyMessages, ...bufferedMessages]) {
    if (!messagesById.has(message.id)) {
      messagesById.set(message.id, message);
    }
  }

  return [...messagesById.values()].sort((left, right) => {
    const timeDifference =
      new Date(left.created_at).getTime() -
      new Date(right.created_at).getTime();

    return timeDifference || left.id - right.id;
  });
};
