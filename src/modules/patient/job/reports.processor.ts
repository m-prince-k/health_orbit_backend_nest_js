import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import * as fs from 'fs';
import * as path from 'path';

@Processor('reports')
export class ReportsProcessor extends WorkerHost {
  async process(job: Job<any>): Promise<any> {
    console.log(`🎯 Processing job: ${job.name} for ID ${job.data.id}`);

    // Simulate PDF generation
    const reportsDir = path.join(__dirname, '../../storage/reports');
    if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });

    const filePath = path.join(reportsDir, job.data.fileName);
    fs.writeFileSync(filePath, `PDF content for report ${job.data.id}`);

    console.log(`✅ Report generated: ${filePath}`);
    return { success: true };
  }

  // Optional: Listen for success or failure
  @OnWorkerEvent('completed')
  onCompleted(job: Job) {
    console.log(`🎉 Job completed: ${job.id}`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, err: Error) {
    console.error(`💥 Job failed: ${job.id}`, err);
  }
}
