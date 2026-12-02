import { useState, useRef, useCallback, useEffect } from "react";
import { fetchEventSource } from "@microsoft/fetch-event-source";
import { resolveChatBlocks, type ChatBlock, type ChatProject } from "./chatBlocks";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  blocks?: ChatBlock[];
}

const CAT_LOADING_MESSAGES = [
  "purring...",
  "stretching...",
  "nonchalanting...",
  "searching...",
  "thinking...",
  "peeping...",
  "staring...",
  "proactiving...",
  "cleaning paws...",
  "meowing...",
];

const CAT_ERROR_MESSAGE = "Something went wrong on my end. I'm probably just taking a nap. Try again later!";

export function useAgentChat(projects: ChatProject[]) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [agentStatus, setAgentStatus] = useState<string | null>(null);
  const activeRequest = useRef<AbortController | null>(null);
  const previousProjectSlugs = useRef<string[]>([]);

  const resetChat = useCallback(() => {
    activeRequest.current?.abort();
    activeRequest.current = null;
    previousProjectSlugs.current = [];
    setMessages([]);
    setIsGenerating(false);
    setAgentStatus(null);
  }, []);

  const sendMessage = useCallback(async (content: string) => {
    const trimmed = content.trim();
    if (!trimmed || activeRequest.current) return;

    const controller = new AbortController();
    activeRequest.current = controller;
    const history = messages
      .filter(({ content }) => content.trim().length > 0)
      .map(({ role, content }) => ({ role, content }));
    const replyIndex = messages.length + 1;
    let reply = "";
    let completed = false;

    const updateReply = (content: string, blocks?: ChatBlock[]) => {
      setMessages((current) => current.map((message, index) =>
        index === replyIndex ? { role: "assistant", content, blocks } : message,
      ));
    };

    setMessages((current) => [
      ...current, { role: "user", content: trimmed }, { role: "assistant", content: "" },
    ]);
    setIsGenerating(true);
    setAgentStatus(CAT_LOADING_MESSAGES[Math.floor(Math.random() * CAT_LOADING_MESSAGES.length)]);

    const baseUrl = process.env.NEXT_PUBLIC_AGENT_URL || "http://localhost:8000";

    try {
      await fetchEventSource(`${baseUrl}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, history }),
        signal: controller.signal,
        openWhenHidden: true,
        onmessage(event) {
          if (completed || controller.signal.aborted) return;

          if (event.event === "done") {
            const { blocks, projectSlugs } = resolveChatBlocks(
              trimmed, reply, projects, previousProjectSlugs.current,
            );
            previousProjectSlugs.current = projectSlugs;
            updateReply(reply, blocks);
            completed = true;
            controller.abort();
            return;
          }

          if (!["token", "status", "error"].includes(event.event)) return;
          let data: { text?: unknown; message?: unknown } | null;
          try {
            data = JSON.parse(event.data);
          } catch {
            return;
          }
          if (!data) return;
          if (event.event === "token" && typeof data.text === "string") {
            reply += data.text;
            updateReply(reply);
            setAgentStatus(null);
          } else if (event.event === "status" && typeof data.message === "string") {
            setAgentStatus(data.message);
          } else if (event.event === "error") {
            previousProjectSlugs.current = [];
            const message = typeof data.message === "string" && data.message ? data.message : CAT_ERROR_MESSAGE;
            updateReply(reply ? `${reply}\n\n${message}` : message);
            completed = true;
            controller.abort();
          }
        },
        onclose() {
          if (!completed) throw new Error("Chat stream ended before completion");
        },
        onerror(error) {
          throw error;
        },
      });
    } catch (error) {
      if (!controller.signal.aborted) {
        previousProjectSlugs.current = [];
        updateReply(reply ? `${reply}\n\n${CAT_ERROR_MESSAGE}` : CAT_ERROR_MESSAGE);
        console.error("Chat error:", error);
      }
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        setIsGenerating(false);
        setAgentStatus(null);
      }
    }
  }, [messages, projects]);

  useEffect(() => () => {
    activeRequest.current?.abort();
    activeRequest.current = null;
  }, []);

  return { messages, isGenerating, agentStatus, sendMessage, resetChat };
}
