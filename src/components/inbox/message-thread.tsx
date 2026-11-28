"use client";

import { useEffect, useRef } from "react";
import { cn, formatDateTime } from "@/lib/utils";

type ThreadMessage = {
  id: string;
  direction: "inbound" | "outbound";
  body: string;
  ai_generated: boolean;
  created_at: string;
};

export function MessageThread({ messages }: { messages: ThreadMessage[] }) {
  const endRef = useRef<HTMLDivElement | null>(null);
  const count = messages.length;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [count]);

  if (messages.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhuma mensagem nesta conversa ainda.
      </p>
    );
  }

  return (
    <div className="flex max-h-[min(70vh,640px)] flex-col gap-3 overflow-y-auto">
      {messages.map((message) => {
        const outbound = message.direction === "outbound";
        return (
          <div
            key={message.id}
            className={cn(
              "flex w-full",
              outbound ? "justify-end" : "justify-start",
            )}
          >
            <div
              className={cn(
                "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm",
                outbound
                  ? "rounded-br-md bg-primary text-primary-foreground"
                  : "rounded-bl-md border border-border/70 bg-card",
              )}
            >
              <p className="whitespace-pre-wrap break-words">{message.body}</p>
              <p
                className={cn(
                  "mt-1.5 text-[11px]",
                  outbound
                    ? "text-primary-foreground/70"
                    : "text-muted-foreground",
                )}
              >
                {formatDateTime(message.created_at)}
                {message.ai_generated ? " · IA" : ""}
                {outbound ? " · enviada" : " · recebida"}
              </p>
            </div>
          </div>
        );
      })}
      <div ref={endRef} />
    </div>
  );
}
