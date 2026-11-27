import { z } from 'zod/v4';
import { ArchitectureReviews, ReviewFault, reviewInput, reviewReport } from './architecture-review.js';

export const reviewTool = {
  name: 'review_architecture',
  description: 'Compare design options and receive an architecture review with validation steps.',
  inputSchema: { ...z.toJSONSchema(reviewInput, { io: 'input', target: 'draft-7' }), type: 'object' as const },
  outputSchema: { ...z.toJSONSchema(reviewReport, { target: 'draft-7' }), type: 'object' as const },
  annotations: { destructiveHint: false, openWorldHint: true },
};

const jobInput = z.object({
  action: z.enum(['start', 'get', 'answer', 'cancel']),
  review: reviewInput.optional(),
  taskId: z.string().uuid().optional(),
  priority: z.string().trim().min(1).max(500).optional(),
}).strict();

export const reviewJobTool = {
  name: 'architecture_review_job',
  description: 'Start, read, answer a clarification for, or cancel a durable architecture review. Use this tool on hosts without native MCP Tasks.',
  inputSchema: { ...z.toJSONSchema(jobInput, { io: 'input', target: 'draft-7' }), type: 'object' as const },
  annotations: { destructiveHint: false, openWorldHint: true },
};

function toolError(text: string) {
  return { content: [{ type: 'text' as const, text }], isError: true };
}

export function callReviewJob(reviews: ArchitectureReviews, owner: string, args: unknown) {
  const parsed = jobInput.safeParse(args);
  if (!parsed.success) return toolError('Invalid architecture review job arguments.');
  const { action, review, taskId, priority } = parsed.data;
  try {
    if (action === 'start') {
      if (!review) return toolError('Provide the review arguments to start a job.');
      const task = reviews.create(owner, review);
      return jobResult(reviews.get(owner, task.taskId));
    }
    if (!taskId) return toolError('Provide the task ID for this job action.');
    if (action === 'answer') {
      if (!priority) return toolError('Provide the priority for this review.');
      reviews.update(owner, taskId, { action: 'accept', content: { priority } });
    }
    if (action === 'cancel') reviews.cancel(owner, taskId);
    return jobResult(reviews.get(owner, taskId));
  } catch (error) {
    if (error instanceof ReviewFault) return toolError(error.message);
    throw error;
  }
}

export function jobResult(result: ReturnType<ArchitectureReviews['get']>) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }], structuredContent: result };
}

export function callImmediateReview(reviews: ArchitectureReviews, input: unknown, signal: AbortSignal) {
  const parsed = reviewInput.safeParse(input);
  if (!parsed.success) return toolError('Invalid architecture review arguments.');
  if (parsed.data.requireClarification) return toolError('Start this review through architecture_review_job to collect clarification.');
  return reviews.immediate(parsed.data, signal);
}
