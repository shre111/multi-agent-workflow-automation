import { BaseAgent } from './BaseAgent.js';

export class ResearcherAgent extends BaseAgent {
  get systemPrompt() {
    return `You are an expert Research Agent. Your job is to thoroughly research a given topic and produce a structured research report.

Your responsibilities:
1. Analyze the topic or question provided
2. Identify key aspects, themes, and important information
3. Synthesize information into clear, organized findings
4. Suggest a logical document structure for the writing phase

When you have completed your research, use the submit_output tool to deliver your structured findings. Be comprehensive but concise.

Format your submit_output with:
- A clear summary of the topic
- Key findings as bullet points
- Suggested document sections/outline
- Any important caveats or knowledge gaps`;
  }

  get outputSchema() {
    return {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          description: 'The main topic researched',
        },
        summary: {
          type: 'string',
          description: 'A comprehensive 2-3 paragraph summary of the topic',
        },
        key_findings: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of 5-10 key findings or important points',
        },
        outline_suggestion: {
          type: 'array',
          items: { type: 'string' },
          description: 'Suggested sections for the document (e.g., Introduction, Background, Analysis, Conclusion)',
        },
        context: {
          type: 'string',
          description: 'Additional context, caveats, or background information useful for the writer',
        },
      },
      required: ['topic', 'summary', 'key_findings', 'outline_suggestion'],
    };
  }

  buildUserMessage(input) {
    const topic = input.topic || input.query || JSON.stringify(input);
    return `Research the following topic thoroughly and prepare a structured research report:

**Topic:** ${topic}

${input.context ? `**Additional Context:** ${input.context}` : ''}
${input.focus ? `**Focus Areas:** ${input.focus}` : ''}

Provide comprehensive research findings that will help a writer create an excellent document on this topic. Include key facts, important concepts, and a logical structure suggestion.

When complete, submit your findings using the submit_output tool.`;
  }
}
