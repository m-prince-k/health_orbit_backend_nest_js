import { applyDecorators, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';

/**
 * Decorator to apply bearer token authentication to feature endpoints
 * This can be used with JWT authentication guards
 * 
 * Example usage:
 * @FeatureAuth()
 * @Get('user-feature/:id')
 * async getUserFeature() { ... }
 */
export function FeatureAuth() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiSecurity('bearerAuth'),
    // Uncomment and provide your JWT guard when available
    // UseGuards(JwtAuthGuard),
  );
}

/**
 * Decorator for admin-only feature endpoints
 * 
 * Example usage:
 * @FeatureAdminAuth()
 * @Post('feature/assign')
 * async assignFeature() { ... }
 */
export function FeatureAdminAuth() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiSecurity('bearerAuth'),
    // Uncomment when guards are available
    // UseGuards(JwtAuthGuard, RolesGuard),
    // SetMetadata('roles', ['admin']),
  );
}

