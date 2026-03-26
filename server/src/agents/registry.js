import { ResearcherAgent } from './ResearcherAgent.js';
import { WriterAgent } from './WriterAgent.js';
import { ReviewerAgent } from './ReviewerAgent.js';

const REGISTRY = {
  researcher: ResearcherAgent,
  writer: WriterAgent,
  reviewer: ReviewerAgent,
};

export function createAgent(agentType, config = {}) {
  const AgentClass = REGISTRY[agentType];
  if (!AgentClass) {
    throw new Error(`Unknown agent type: ${agentType}. Available: ${Object.keys(REGISTRY).join(', ')}`);
  }
  return new AgentClass(config);
}

export function getAvailableAgents() {
  return Object.keys(REGISTRY);
}
