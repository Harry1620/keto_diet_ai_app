import 'dotenv/config';
import os from 'os';
import {
  claimKnowledgeJob,
  failKnowledgeJob,
  processKnowledgeJob,
} from '../services/knowledgeWorkerService';

const workerName = `${os.hostname()}-${process.pid}`;
const pollIntervalMs = Number(process.env.KNOWLEDGE_WORKER_POLL_MS ?? 3000);
const concurrency = Math.max(
  1,
  Number(process.env.KNOWLEDGE_WORKER_CONCURRENCY ?? 4),
);
let stopping = false;

async function work(): Promise<void> {
  while (!stopping) {
    const job = await claimKnowledgeJob(workerName);
    if (!job) {
      await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
      continue;
    }
    try {
      await processKnowledgeJob(job);
    } catch (error) {
      console.error(`Knowledge job ${job.id} failed:`, error);
      await failKnowledgeJob(job, error);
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
void Promise.all(Array.from({ length: concurrency }, () => work()));
