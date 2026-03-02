export interface LLMMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface LLMResponse {
  content: string;
  toolCalls: ToolCall[];
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
}

export interface LLMProvider {
  chat(
    messages: LLMMessage[],
    options?: {
      tools?: ToolDefinition[];
      temperature?: number;
      maxTokens?: number;
    },
  ): Promise<LLMResponse>;
}

export interface LLMConfig {
  provider: "claude" | "openai";
  apiKey: string;
  model?: string;
  maxTokens?: number;
}
