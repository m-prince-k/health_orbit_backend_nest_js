import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class ReportsService {
  constructor(@InjectQueue('reports') private readonly reportsQueue: Queue) {}

  async generateReport(id: number) {
    const fileName = `report-${new Date().toISOString().replace(/[:.]/g, '-')}.pdf`;

    // 👇 Equivalent to Laravel's dispatch(new PdfGenerationJob(...))
    await this.reportsQueue.add('generate-pdf', {
      id,
      fileName,
    });

    const downloadLink = `${process.env.APP_URL || 'http://localhost:3000'}/storage/reports/${fileName}`;

    return { download_link: downloadLink };
  }
}
