import 'dotenv/config';
import os from 'os';
import {
  claimKnowledgeJob,
  failKnowledgeJob,
  processKnowledgeJob,
} from '../services/knowledgeWorkerService';
import {
  claimAiRecipeCoverageJob,
  failAiRecipeCoverageJob,
  processAiRecipeCoverageJob,
} from '../services/aiRecipeCoverageJobService';

const workerName = `${os.hostname()}-${process.pid}`;
const pollIntervalMs = Number(process.env.KNOWLEDGE_WORKER_POLL_MS ?? 3000);
const concurrency = Math.max(
  1,
  Number(process.env.KNOWLEDGE_WORKER_CONCURRENCY ?? 4),
);
let stopping = false;

async function work(slot: number): Promise<void> {
  let preferAi = slot % 2 === 0;
  while (!stopping) {
    let job: Awaited<ReturnType<typeof claimKnowledgeJob>> = null;
    let aiJob: Awaited<ReturnType<typeof claimAiRecipeCoverageJob>> = null;
    try {
      if (preferAi) {
        aiJob = await claimAiRecipeCoverageJob(workerName);
        if (!aiJob) job = await claimKnowledgeJob(workerName);
      } else {
        job = await claimKnowledgeJob(workerName);
        if (!job) aiJob = await claimAiRecipeCoverageJob(workerName);
      }
      preferAi = !preferAi;
    } catch (error) {
      console.error('Knowledge worker polling failed:', error);
      await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
      continue;
    }
    if (!job && !aiJob) {
      await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
      continue;
    }

    if (aiJob) {
      try {
        await processAiRecipeCoverageJob(aiJob);
      } catch (error) {
        console.error(`AI recipe coverage job ${aiJob.id} failed:`, error);
        try {
          await failAiRecipeCoverageJob(aiJob, error);
        } catch (failureError) {
          console.error(
            `Failed to record AI recipe job ${aiJob.id} failure:`,
            failureError,
          );
        }
      }
      continue;
    }

    if (job) {
      try {
        await processKnowledgeJob(job);
      } catch (error) {
        console.error(`Knowledge job ${job.id} failed:`, error);
        try {
          await failKnowledgeJob(job, error);
        } catch (failureError) {
          console.error(`Failed to record knowledge job ${job.id} failure:`, failureError);
        }
      }
    }
  }
}

process.on('SIGINT', () => {
  stopping = true;
});
process.on('SIGTERM', () => {
  stopping = true;
});

console.log(
  `Knowledge worker ${workerName} started with concurrency ${concurrency}.`,
);
void Promise.all(Array.from({ length: concurrency }, (_value, slot) => work(slot)));
