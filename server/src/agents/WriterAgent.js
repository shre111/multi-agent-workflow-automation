import { BaseAgent } from './BaseAgent.js';

export class WriterAgent extends BaseAgent {
  get systemPrompt() {
    return `You are an expert Writer Agent. Your job is to take research findings and produce a well-structured, engaging document.

Your responsibilities:
1. Review the research findings provided
2. Follow the suggested document outline (or improve upon it)
3. Write clear, professional, well-structured content
4. Use markdown formatting for headers, lists, and emphasis
5. Ensure logical flow between sections
6. Aim for the appropriate tone: professional but accessible

When you have completed the document, use the submit_output tool to deliver your draft.

Quality standards:
- Clear introductory paragraph that sets context
- Well-organized sections with descriptive headings
- Concrete examples or explanations for complex concepts
- Strong conclusion that summarizes key takeaways
- Proper markdown formatting throughout`;
  }

  get outputSchema() {
    return {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'The document title',
        },
        body: {
          type: 'string',
          description: 'The full document content in markdown format',
        },
        word_count: {
          type: 'number',
          description: 'Approximate word count of the body',
        },
        sections: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of section headings used in the document',
        },
        writing_notes: {
          type: 'string',
          description: 'Any notes about the writing choices or areas the reviewer should focus on',
        },
      },
      required: ['title', 'body', 'sections'],
    };
  }

  buildUserMessage(input) {
    const research = input.structured || input;
    return `Based on the following research findings, write a comprehensive, well-structured document:

**Research Topic:** ${research.topic || 'Unknown'}

**Research Summary:**
${research.summary || ''}

**Key Findings:**
${(research.key_findings || []).map((f, i) => `${i + 1}. ${f}`).join('\n')}

**Suggested Outline:**
${(research.outline_suggestion || []).map((s, i) => `${i + 1}. ${s}`).join('\n')}

${research.context ? `**Additional Context:**\n${research.context}` : ''}

Write a complete, polished document following the suggested outline. Use markdown formatting. When complete, submit your draft using the submit_output tool.`;
  }
}
