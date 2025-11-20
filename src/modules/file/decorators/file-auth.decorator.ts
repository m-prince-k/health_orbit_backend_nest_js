import { applyDecorators, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';

/**
 * Decorator to apply bearer token authentication to file endpoints
 * This can be used with JWT authentication guards
 * 
 * Example usage:
 * @FileAuth()
 * @Get('download-file/:filename')
 * async downloadFile() { ... }
 */
export function FileAuth() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiSecurity('bearerAuth'),
    // Uncomment and provide your JWT guard when available
    // UseGuards(JwtAuthGuard),
  );
}

/**
 * Decorator for admin-only file endpoints
 * 
 * Example usage:
 * @FileAdminAuth()
 * @Get('extension-pdf/:taskId')
 * async downloadExtensionPdf() { ... }
 */
export function FileAdminAuth() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiSecurity('bearerAuth'),
    // Uncomment when guards are available
    // UseGuards(JwtAuthGuard, RolesGuard),
    // SetMetadata('roles', ['admin']),
  );
}

