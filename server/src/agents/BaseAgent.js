import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

/**
 * BaseAgent - Abstract base class for all agents.
 * Subclasses must implement: systemPrompt, outputSchema, toolDefinitions, parseOutput
 */
export class BaseAgent {
  constructor(config = {}) {
    this.model = config.model || 'claude-opus-4-6';
    this.maxTokens = config.max_tokens || 4096;
    this.maxRetries = 3;
  }

  get systemPrompt() {
    throw new Error('Subclass must implement systemPrompt');
  }

  get toolDefinitions() {
    return [];
  }

  /**
   * Execute the agent with the given input, yielding stream chunks.
   * Final chunk will have { type: 'final', structured: {...} }
   * @param {object} input - Input data for the agent
   * @yields {{ type: 'text'|'tool_use'|'tool_result'|'final', content: string, structured?: object }}
   */
  async *execute(input) {
    const userMessage = this.buildUserMessage(input);
    const messages = [{ role: 'user', content: userMessage }];

    let attempts = 0;
    while (attempts < this.maxRetries) {
      try {
        yield* this._runAgentLoop(messages);
        return;
      } catch (err) {
        attempts++;
        if (attempts >= this.maxRetries) throw err;
        const isRetryable = err.status === 429 || (err.status >= 500 && err.status < 600);
        if (!isRetryable) throw err;
        const delay = Math.pow(2, attempts) * 1000;
        console.warn(`Agent retry ${attempts}/${this.maxRetries} after ${delay}ms: ${err.message}`);
        yield { type: 'status', content: `Retrying after error: ${err.message}` };
        await new Promise(r => setTimeout(r, delay));
      }
    }
  }

  async *_runAgentLoop(messages) {
    const tools = [
      ...this.toolDefinitions,
      this._submitOutputTool(),
    ];

    let loopCount = 0;
    let finalOutput = null;

    while (loopCount < 10) {
      loopCount++;
      const toolUseBlocks = [];
      let accumulatedText = '';

      // Stream the response
      const stream = client.messages.stream({
        model: this.model,
        max_tokens: this.maxTokens,
        system: this.systemPrompt,
        thinking: { type: 'adaptive' },
        messages,
        tools,
      });

      for await (const event of stream) {
        if (event.type === 'content_block_delta') {
          if (event.delta.type === 'text_delta') {
            accumulatedText += event.delta.text;
            yield { type: 'text', content: event.delta.text };
          } else if (event.delta.type === 'input_json_delta') {
            // Tool input streaming - accumulate silently
          }
        } else if (event.type === 'content_block_start') {
          if (event.content_block.type === 'tool_use') {
            toolUseBlocks.push({
              id: event.content_block.id,
              name: event.content_block.name,
              inputJson: '',
            });
          }
        } else if (event.type === 'content_block_delta') {
          if (event.delta.type === 'input_json_delta' && toolUseBlocks.length > 0) {
            toolUseBlocks[toolUseBlocks.length - 1].inputJson += event.delta.partial_json || '';
          }
        }
      }

      const finalMessage = await stream.finalMessage();

      // Collect tool use blocks from final message
      const toolCalls = finalMessage.content.filter(b => b.type === 'tool_use');

      if (finalMessage.stop_reason === 'end_turn' || toolCalls.length === 0) {
        // No tool calls - extract structured output from text
        finalOutput = this.parseOutputFromText(accumulatedText);
        break;
      }

      // Process tool calls
      messages.push({ role: 'assistant', content: finalMessage.content });
      const toolResults = [];

      for (const toolCall of toolCalls) {
        yield { type: 'tool_use', content: `Using tool: ${toolCall.name}` };

        if (toolCall.name === 'submit_output') {
          finalOutput = toolCall.input;
          yield { type: 'status', content: 'Finalizing structured output...' };
          toolResults.push({
            type: 'tool_result',
            tool_use_id: toolCall.id,
            content: 'Output submitted successfully.',
          });
        } else {
          // Handle agent-specific tools
          try {
            const result = await this.handleToolCall(toolCall.name, toolCall.input);
            yield { type: 'tool_result', content: `Tool ${toolCall.name} completed` };
            toolResults.push({
              type: 'tool_result',
              tool_use_id: toolCall.id,
              content: typeof result === 'string' ? result : JSON.stringify(result),
            });
          } catch (err) {
            toolResults.push({
              type: 'tool_result',
              tool_use_id: toolCall.id,
              content: `Error: ${err.message}`,
              is_error: true,
            });
          }
        }
      }

      messages.push({ role: 'user', content: toolResults });

      // If we got final output from submit_output, we're done
      if (finalOutput && toolCalls.some(t => t.name === 'submit_output')) {
        break;
      }
    }

    if (!finalOutput) {
      finalOutput = this.parseOutputFromText('');
    }

    yield { type: 'final', content: JSON.stringify(finalOutput), structured: finalOutput };
  }

  _submitOutputTool() {
    return {
      name: 'submit_output',
      description: 'Submit your final structured output when you are done. Use this to deliver your completed work.',
      input_schema: this.outputSchema,
    };
  }

  buildUserMessage(input) {
    return `Please complete your assigned task with the following input:\n\n${JSON.stringify(input, null, 2)}`;
  }

  // Override in subclasses for custom tool handling
  async handleToolCall(name, input) {
    throw new Error(`Unknown tool: ${name}`);
  }

  // Fallback: parse structured output from free text
  parseOutputFromText(text) {
    // Try to extract JSON from the text
    const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[1] || jsonMatch[0]);
      } catch {
        // ignore
      }
    }
    return { content: text, raw: true };
  }
}
