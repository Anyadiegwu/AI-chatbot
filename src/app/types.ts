export type Role = "user" | "agent";

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
  isError?: boolean;
}

export interface ChatHistory {
  human: string;
  ai: string;
}