import { useState, useRef, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, Loader2, ExternalLink
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useSendChatMessage } from "@workspace/api-client-react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  detectedAddress?: string | null;
  detectedNetwork?: string | null;
  analysisId?: number | null;
  isError?: boolean;
}


function MarkdownLine({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return <strong key={i} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith("`") && part.endsWith("`")) {
          return <code key={i} className="px-1 py-0.5 bg-secondary rounded text-xs font-mono text-primary">{part.slice(1, -1)}</code>;
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

function MarkdownContent({ content }: { content: string }) {
  const lines = content.split("\n");
  const elements: React.JSX.Element[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      elements.push(
        <pre key={i} className="bg-secondary/80 rounded-md p-3 my-2 overflow-x-auto text-xs font-mono text-foreground border border-border">
          {codeLines.join("\n")}
        </pre>
      );
    } else if (line.startsWith("### ")) {
      elements.push(<h3 key={i} className="text-sm font-bold text-foreground mt-4 mb-1.5">{line.slice(4)}</h3>);
    } else if (line.startsWith("## ")) {
      elements.push(<h2 key={i} className="text-base font-bold text-foreground mt-4 mb-2">{line.slice(3)}</h2>);
    } else if (line.startsWith("# ")) {
      elements.push(<h1 key={i} className="text-lg font-bold text-foreground mt-2 mb-2">{line.slice(2)}</h1>);
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      const items: string[] = [];
      while (i < lines.length && (lines[i].startsWith("- ") || lines[i].startsWith("* "))) {
        items.push(lines[i].slice(2));
        i++;
      }
      elements.push(
        <ul key={i} className="my-2 space-y-1">
          {items.map((item, j) => (
            <li key={j} className="flex gap-2 text-sm">
              <span className="text-primary mt-0.5 shrink-0">•</span>
              <span className="text-foreground/90"><MarkdownLine text={item} /></span>
            </li>
          ))}
        </ul>
      );
      continue;
    } else if (/^\d+\. /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\. /.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\. /, ""));
        i++;
      }
      elements.push(
        <ol key={i} className="my-2 space-y-1 list-none">
          {items.map((item, j) => (
            <li key={j} className="flex gap-2 text-sm">
              <span className="text-muted-foreground font-mono text-xs mt-0.5 shrink-0 w-4">{j + 1}.</span>
              <span className="text-foreground/90"><MarkdownLine text={item} /></span>
            </li>
          ))}
        </ol>
      );
      continue;
    } else if (line.startsWith("---") || line.startsWith("___")) {
      elements.push(<hr key={i} className="my-3 border-border" />);
    } else if (line.trim() === "") {
      elements.push(<div key={i} className="h-2" />);
    } else {
      elements.push(
        <p key={i} className="text-sm text-foreground/90 leading-relaxed">
          <MarkdownLine text={line} />
        </p>
      );
    }
    i++;
  }

  return <div className="space-y-0.5">{elements}</div>;
}

function ThinkingDots() {
  return (
    <div className="flex items-center gap-1 py-1">
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-primary/60"
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
        />
      ))}
    </div>
  );
}

export default function Chat() {
  const [, setLocation] = useLocation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const mutation = useSendChatMessage();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isThinking) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setIsThinking(true);

    try {
      const response = await mutation.mutateAsync({
        data: {
          messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
        },
      });

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: response.content,
        detectedAddress: response.detectedAddress,
        detectedNetwork: response.detectedNetwork,
        analysisId: response.analysisId,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "⚠️ Failed to reach the AI. Check your connection and try again.",
        isError: true,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsThinking(false);
      setTimeout(() => textareaRef.current?.focus(), 50);
    }
  }, [messages, isThinking, mutation]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleSuggestion = (text: string) => {
    sendMessage(text);
  };

  const isEmpty = messages.length === 0;

  return (
    <div className="flex flex-col h-full min-h-0 relative">
      {/* Warm radial glow at top */}
      <div className="absolute top-0 left-0 right-0 h-64 glow-radial pointer-events-none z-0" />

      {/* Messages area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto scroll-smooth relative z-10">
        {isEmpty ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col items-center justify-center min-h-full px-4 py-8"
          >
            {/* OMEN Hero Banner */}
            <div className="w-full max-w-3xl mx-auto mb-6 rounded-2xl overflow-hidden shadow-lg border border-border">
              <img
                src="/omen-hero.png"
                alt="The exploit is here. You just haven't seen it yet."
                className="w-full h-auto object-cover"
                loading="eager"
              />
            </div>

            <h1 className="text-2xl font-bold text-foreground mb-2 tracking-tight">Web3 Shield AI</h1>
            <p className="text-muted-foreground text-sm text-center max-w-md mb-8 leading-relaxed">
              Ask me to analyze any DeFi protocol, smart contract, or token.
              <br />I scan for vulnerabilities using live Forta Network threat data.
            </p>
          </motion.div>
        ) : (
          <div className="max-w-3xl mx-auto px-4 py-6 space-y-0">
            <AnimatePresence initial={false}>
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="py-3"
                >
                  {msg.role === "user" ? (
                    <div className="flex gap-3 justify-end">
                      <div className="bg-primary/10 border border-primary/20 rounded-2xl rounded-tr-sm px-4 py-2.5 max-w-[85%]">
                        <p className="text-sm text-foreground whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-3.5">
                      <div className="w-8 h-8 rounded-full bg-primary/15 border border-primary/25 flex items-center justify-center shrink-0 mt-0.5 overflow-hidden">
                        <img src="/omen-logo.png" alt="AI" className="w-5 h-5 object-contain" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-muted-foreground mb-0.5 font-medium">Web3 Shield AI</p>
                        <div className={`bg-card border rounded-xl px-4 py-3 shadow-sm ${msg.isError ? "border-destructive/30" : "border-border"}`}>
                          <MarkdownContent content={msg.content} />
                          {(msg.detectedAddress || msg.analysisId) && (
                            <div className="mt-3 pt-3 border-t border-border flex items-center gap-2 flex-wrap">
                              {msg.detectedAddress && (
                                <span className="text-[11px] font-mono text-muted-foreground bg-secondary px-2 py-0.5 rounded">
                                  {msg.detectedAddress.slice(0, 10)}...{msg.detectedAddress.slice(-6)}
                                  {msg.detectedNetwork && ` · ${msg.detectedNetwork}`}
                                </span>
                              )}
                              {msg.analysisId && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 px-2 text-xs text-primary gap-1"
                                  onClick={() => setLocation(`/analysis/${msg.analysisId}`)}
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  View full analysis
                                </Button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {isThinking && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-3.5 py-3"
              >
                <div className="w-8 h-8 rounded-full bg-primary/15 border border-primary/25 flex items-center justify-center shrink-0 mt-0.5 overflow-hidden">
                  <img src="/omen-logo.png" alt="AI" className="w-5 h-5 object-contain" />
                </div>
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground mb-0.5 font-medium">Web3 Shield AI</p>
                  <div className="bg-card border border-border rounded-xl px-4 py-3 shadow-sm">
                    <ThinkingDots />
                  </div>
                </div>
              </motion.div>
            )}

            <div ref={bottomRef} className="h-4" />
          </div>
        )}
      </div>

      {/* Input bar */}
      <div className="border-t border-border bg-card/80 backdrop-blur-sm px-4 py-3 shrink-0 relative z-10">
        <div className="max-w-3xl mx-auto">
          <div className="flex gap-2 items-end">
            <div className="flex-1 relative">
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about a protocol, paste a contract address, or type $TOKEN..."
                className="resize-none bg-secondary border-input text-base min-h-[56px] max-h-40 pr-4 py-3.5 rounded-xl text-foreground leading-relaxed"
                rows={1}
                disabled={isThinking}
                data-testid="input-chat"
              />
            </div>
            <Button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || isThinking}
              size="icon"
              className="w-14 h-14 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 shrink-0 shadow-md"
              data-testid="button-send"
            >
              {isThinking ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </Button>
          </div>
          <p className="text-[11px] text-muted-foreground/60 mt-1.5 text-center">
            Powered by Venice AI (Llama 3.3 70B) + Forta Network live threat data · Enter to send
          </p>
        </div>
      </div>
    </div>
  );
}
