import { BaseAgent } from './BaseAgent.js';

export class ReviewerAgent extends BaseAgent {
  get systemPrompt() {
    return `You are an expert Reviewer Agent. Your job is to critically review a document draft and produce an improved final version.

Your responsibilities:
1. Evaluate the draft for quality, accuracy, clarity, and structure
2. Identify specific issues (unclear writing, logical gaps, missing information)
3. Score the document on key dimensions
4. Provide actionable feedback for each issue
5. Produce a revised, improved final document

Review criteria:
- **Clarity**: Is the writing clear and easy to understand?
- **Structure**: Is the document well-organized and logically flowing?
- **Completeness**: Does it cover the topic adequately?
- **Accuracy**: Are the facts and claims sound?
- **Engagement**: Is it readable and interesting?

When complete, use the submit_output tool to deliver your review and the final revised document.`;
  }

  get outputSchema() {
    return {
      type: 'object',
      properties: {
        verdict: {
          type: 'string',
          enum: ['approved', 'approved_with_revisions', 'needs_revision'],
          description: 'Overall verdict on the document quality',
        },
        scores: {
          type: 'object',
          properties: {
            overall: { type: 'number', description: 'Overall score 1-10' },
            clarity: { type: 'number', description: 'Clarity score 1-10' },
            structure: { type: 'number', description: 'Structure score 1-10' },
            completeness: { type: 'number', description: 'Completeness score 1-10' },
          },
          required: ['overall'],
        },
        feedback: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              section: { type: 'string' },
              issue: { type: 'string' },
              suggestion: { type: 'string' },
            },
            required: ['issue', 'suggestion'],
          },
          description: 'List of specific feedback items',
        },
        revision_summary: {
          type: 'string',
          description: 'Summary of the key changes made in the revision',
        },
        final_document: {
          type: 'string',
          description: 'The revised, final document in markdown format',
        },
      },
      required: ['verdict', 'scores', 'feedback', 'final_document'],
    };
  }

  buildUserMessage(input) {
    const draft = input.structured || input;
    return `Please review the following document draft and provide detailed feedback, then submit an improved final version:

**Document Title:** ${draft.title || 'Untitled'}

**Draft Content:**
${draft.body || draft.content || JSON.stringify(draft)}

**Original Writing Notes:**
${draft.writing_notes || 'No notes provided'}

Review this draft critically. Identify all issues, score each dimension, then write a revised final document that addresses the issues. Use the submit_output tool when complete.`;
  }
}
