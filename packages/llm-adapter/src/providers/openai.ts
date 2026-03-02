import OpenAI from "openai";
import type {
  LLMProvider,
  LLMMessage,
  LLMResponse,
  ToolDefinition,
  ToolCall,
} from "../types.js";

export class OpenAIProvider implements LLMProvider {
  private client: OpenAI;
  private model: string;
  private maxTokens: number;

  constructor(apiKey: string, model?: string, maxTokens?: number) {
    this.client = new OpenAI({ apiKey });
    this.model = model ?? "gpt-4o";
    this.maxTokens = maxTokens ?? 1024;
  }

  async chat(
    messages: LLMMessage[],
    options?: {
      tools?: ToolDefinition[];
      temperature?: number;
      maxTokens?: number;
    },
  ): Promise<LLMResponse> {
    const openaiMessages: OpenAI.Chat.ChatCompletionMessageParam[] =
      messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

    const tools: OpenAI.Chat.ChatCompletionTool[] | undefined =
      options?.tools?.map((t) => ({
        type: "function" as const,
        function: {
          name: t.name,
          description: t.description,
          parameters: t.parameters,
        },
      }));

    const response = await this.client.chat.completions.create({
      model: this.model,
      max_tokens: options?.maxTokens ?? this.maxTokens,
      messages: openaiMessages,
      ...(tools?.length ? { tools } : {}),
      ...(options?.temperature !== undefined
        ? { temperature: options.temperature }
        : {}),
    });

    const choice = response.choices[0];
    const toolCalls: ToolCall[] =
      choice.message.tool_calls?.map((tc) => ({
        id: tc.id,
        name: tc.function.name,
        arguments: JSON.parse(tc.function.arguments),
      })) ?? [];

    return {
      content: choice.message.content ?? "",
      toolCalls,
      usage: {
        inputTokens: response.usage?.prompt_tokens ?? 0,
        outputTokens: response.usage?.completion_tokens ?? 0,
      },
    };
  }
}
