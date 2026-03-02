import { ClaudeProvider } from "./providers/claude.js";
import { OpenAIProvider } from "./providers/openai.js";
import type { LLMProvider, LLMConfig } from "./types.js";

export function createLLMProvider(config: LLMConfig): LLMProvider {
  switch (config.provider) {
    case "claude":
      return new ClaudeProvider(config.apiKey, config.model, config.maxTokens);
    case "openai":
      return new OpenAIProvider(config.apiKey, config.model, config.maxTokens);
    default:
      throw new Error(`Unsupported LLM provider: ${config.provider}`);
  }
}

export { ClaudeProvider } from "./providers/claude.js";
export { OpenAIProvider } from "./providers/openai.js";
export { spendCoachTools } from "./tools/spend-coach-tools.js";
export type {
  LLMProvider,
  LLMConfig,
  LLMMessage,
  LLMResponse,
  ToolDefinition,
  ToolCall,
} from "./types.js";
