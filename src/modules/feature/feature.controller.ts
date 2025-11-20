import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBody,
  ApiBearerAuth,
  ApiOkResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../../entities/user.entity';
import { FeatureService } from './feature.service';
import {
  CreateFeatureDto,
  UpdateFeatureDto,
  AssignFeatureToUserDto,
  CheckFeatureAccessDto,
  FeatureListDto,
  ToggleFeatureAccessDto,
  FeatureAccessDto,
  FeatureAccessItemDto,
} from './dto/feature.dto';

@ApiTags('Feature Flaging')
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class FeatureController {
  constructor(private readonly featureService: FeatureService) {}

  @Get('user-feature/:id')
  @Roles('admin')
  @ApiOperation({ summary: 'Get user feature', description: 'Retrieve features assigned to a user by their ID' })
  @ApiParam({ name: 'id', description: 'User ID', type: Number, example: 1 })
  @ApiOkResponse({
    description: 'Features retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'object',
          description: 'Feature access map with feature names/IDs as keys and state (0 or 1) as values',
          example: { 'john.doe': 1, 'jane.doe': 0 },
        },
        status: { type: 'number', example: 200 },
      },
    },
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Bad request - Invalid user ID' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'User not found' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized - Invalid or missing JWT token' })
  @HttpCode(HttpStatus.OK)
  async getUserFeature(@Param('id', ParseIntPipe) id: number) {
    return this.featureService.getUserFeature(id);
  }

  @Post('add-feature')
  @Roles('admin')
  @ApiOperation({ summary: 'Add features from routes', description: 'Add features automatically from application routes' })
  @ApiBody({
    type: CreateFeatureDto,
    description: 'Feature data to add',
    examples: {
      example1: {
        value: {
          name: 'patient.create',
          route: '/api/patients',
          description: 'Create patient feature',
        },
        description: 'Complete feature creation',
      },
    },
  })
  @ApiOkResponse({
    description: 'Feature added successfully',
    schema: {
      type: 'object',
      properties: {
        data: { type: 'string', example: 'Feature added successfully' },
        status: { type: 'number', example: 200 },
      },
    },
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Feature already exists' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Route service not available' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized - Invalid or missing JWT token' })
  @HttpCode(HttpStatus.OK)
  async addFeature(@Body() dto: CreateFeatureDto) {
    return this.featureService.addFeature(dto);
  }

  @Post('feature/assign')
  @Roles('admin')
  @ApiOperation({ summary: 'Assign features to a user', description: 'Assign or update feature access for a specific user' })
  @ApiBody({
    type: AssignFeatureToUserDto,
    description: 'Features to assign to user',
    examples: {
      example1: {
        value: {
          user_id: 1,
          features: [
            { feature_id: 1, enable: 1 },
            { feature_id: 2, enable: 0 },
          ],
        },
        description: 'Assign multiple features',
      },
    },
  })
  @ApiOkResponse({
    description: 'Feature assigned successfully',
    schema: {
      type: 'boolean',
      example: true,
    },
  })
  @ApiResponse({ status: HttpStatus.UNPROCESSABLE_ENTITY, description: 'Validation error - Invalid input data' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized - Invalid or missing JWT token' })
  @HttpCode(HttpStatus.OK)
  async assignFeatureToUser(@Body() dto: AssignFeatureToUserDto, @CurrentUser() user: User) {
    if (!user || !user.id) {
      throw new BadRequestException('Invalid user authentication');
    }
    const createdById = user.id;
    const features: FeatureAccessItemDto[] = Array.isArray(dto) ? dto : dto.features || [];
    const userId = (dto as any).user_id || (dto as any).id;
    if (!userId || isNaN(Number(userId)) || Number(userId) <= 0) {
      throw new BadRequestException('Invalid user ID');
    }
    return this.featureService.assignFeatureToUser(Number(userId), features, createdById);
  }

  @Get('check-feature-access')
  @Roles('admin')
  @ApiOperation({ summary: "Check user's access to a feature", description: 'Check if a user has access to a specific feature' })
  @ApiQuery({ name: 'user_id', description: 'User ID', type: Number, required: true, example: 1 })
  @ApiQuery({ name: 'feature_id', description: 'Feature ID', type: String, required: true, example: '1' })
 
  @ApiResponse({ status: HttpStatus.UNPROCESSABLE_ENTITY, description: 'Validation error - Invalid user_id or feature_id' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized - Invalid or missing JWT token' })
  @HttpCode(HttpStatus.OK)
  async checkFeatureAccess(@Query() query: CheckFeatureAccessDto) {
    if (!query.user_id || isNaN(Number(query.user_id)) || Number(query.user_id) <= 0) {
      throw new BadRequestException('Invalid user ID');
    }
    if (!query.feature_id || isNaN(Number(query.feature_id))) {
      throw new BadRequestException('Invalid feature ID');
    }
    return this.featureService.checkFeatureAccess(query);
  }

  @Post('features')
  @Roles('admin')
  @ApiOperation({ summary: 'List features for a user', description: 'Retrieve features with pagination and filtering options' })
  @ApiQuery({ name: 'id', description: 'Feature ID (optional)', type: Number, required: false, example: 1 })
  @ApiBody({ type: FeatureListDto, required: false })

  @ApiResponse({ status: HttpStatus.UNPROCESSABLE_ENTITY, description: 'Validation error - Invalid query parameters' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Feature not found' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized - Invalid or missing JWT token' })
  @HttpCode(HttpStatus.OK)
  async featureList(@Body() body: FeatureListDto, @Query() query: FeatureListDto, @Query('id') id?: string) {
    const dto = { ...query, ...body };
    const featureId = id ? Number(id) : undefined;
    if (featureId !== undefined && (isNaN(featureId) || featureId <= 0)) {
      throw new BadRequestException('Invalid feature ID');
    }
    return this.featureService.featureList(dto, featureId);
  }

  @Get('features/:id')
  @Roles('admin')
  @ApiOperation({ summary: 'Get feature by ID', description: 'Retrieve a single feature by ID' })
  @ApiParam({ name: 'id', description: 'Feature ID', type: Number, example: 1 })

  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Feature not found' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized - Invalid or missing JWT token' })
  @HttpCode(HttpStatus.OK)
  async getFeatureById(@Param('id', ParseIntPipe) id: number) {
    return this.featureService.featureList({}, id);
  }

  @Post('feature/update/:id')
  @Roles('admin')
  @ApiOperation({ summary: 'Toggle feature access for a user', description: 'Update feature access state for a user' })
  @ApiParam({ name: 'id', description: 'Feature ID', type: Number, example: 1 })
  @ApiBody({
    type: ToggleFeatureAccessDto,
    examples: {
      example1: {
        value: { user_id: 1, feature_id: 1, state_id: 1 },
        description: 'Enable feature access',
      },
      example2: {
        value: { user_id: 1, feature_id: 1, state_id: 0 },
        description: 'Disable feature access',
      },
    },
  })
  @ApiOkResponse({
    description: 'Feature access toggled successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Access updated successfully' },
        status: { type: 'number', example: 200 },
      },
    },
  })
  @ApiResponse({ status: HttpStatus.UNPROCESSABLE_ENTITY, description: 'Validation error or feature/user not found' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized - Invalid or missing JWT token' })
  @HttpCode(HttpStatus.OK)
  async toggleFeatureAccess(@Body() dto: ToggleFeatureAccessDto) {
    if (!dto.user_id || isNaN(Number(dto.user_id)) || Number(dto.user_id) <= 0) {
      throw new BadRequestException('Invalid user ID');
    }
    if (!dto.feature_id || isNaN(Number(dto.feature_id)) || Number(dto.feature_id) <= 0) {
      throw new BadRequestException('Invalid feature ID');
    }
    return this.featureService.toggleFeatureAccess(dto);
  }

  @Post('feature/access')
  @Roles('admin')
  @ApiOperation({ summary: 'Update feature access for a user', description: 'Create or update feature access for a user' })
  @ApiBody({
    type: FeatureAccessDto,
    examples: {
      example1: {
        value: { user_id: 1, feature_id: 1, state_id: 1 },
        description: 'Enable feature access',
      },
      example2: {
        value: { user_id: 1, feature_id: 2, state_id: 0 },
        description: 'Disable feature access',
      },
    },
  })
  @ApiOkResponse({
    description: 'Feature access updated successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Access updated successfully' },
        status: { type: 'number', example: 200 },
      },
    },
  })
  @ApiResponse({ status: HttpStatus.UNPROCESSABLE_ENTITY, description: 'Validation error or feature/user not found' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized - Invalid or missing JWT token' })
  @HttpCode(HttpStatus.OK)
  async featureAccess(@Body() dto: FeatureAccessDto) {
    if (dto.user_id && (isNaN(Number(dto.user_id)) || Number(dto.user_id) <= 0)) {
      throw new BadRequestException('Invalid user ID');
    }
    if (dto.feature_id !== undefined && (isNaN(Number(dto.feature_id)) || Number(dto.feature_id) <= 0)) {
      throw new BadRequestException('Invalid feature ID');
    }
    return this.featureService.featureAccess(dto);
  }

  @Put('feature/:id')
  @Roles('admin')
  @ApiOperation({ summary: 'Update a feature', description: 'Update feature details (name, route, description)' })
  @ApiParam({ name: 'id', description: 'Feature ID', type: Number, example: 1 })
  @ApiBody({
    type: UpdateFeatureDto,
    examples: {
      example1: {
        value: { name: 'patient.create', route: '/api/patients', description: 'Create patient feature' },
        description: 'Update all fields',
      },
      example2: {
        value: { name: 'patient.update' },
        description: 'Update only name',
      },
    },
  })
  @ApiOkResponse({
    description: 'Feature updated successfully',
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'object',
          properties: {
            id: { type: 'number', example: 1 },
            name: { type: 'string', example: 'patient.create' },
            route: { type: 'string', example: '/api/patients', nullable: true },
            description: { type: 'string', example: 'Create patient feature', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        message: { type: 'string', example: 'Feature updated successfully' },
        status: { type: 'number', example: 200 },
      },
    },
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Feature not found' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized - Invalid or missing JWT token' })
  @HttpCode(HttpStatus.OK)
  async updateFeature(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateFeatureDto) {
    
    return this.featureService.updateFeature(id, dto);
  }

  @Post('feature/add')
  @Roles('admin')
  @ApiOperation({ summary: 'Add a new feature', description: 'Create a new feature with name, route, and description' })
  @ApiBody({
    type: CreateFeatureDto,
    examples: {
      example1: {
        value: {
          name: 'patient.create',
          route: '/api/patients',
          description: 'Create patient feature',
        },
        description: 'Complete feature creation',
      },
      example2: {
        value: {
          name: 'patient.delete',
          description: 'Delete patient feature',
        },
        description: 'Feature without route',
      },
    },
  })
  @ApiOkResponse({
    description: 'Feature added successfully',
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'object',
          properties: {
            id: { type: 'number', example: 1 },
            name: { type: 'string', example: 'patient.create' },
            route: { type: 'string', example: '/api/patients', nullable: true },
            description: { type: 'string', example: 'Create patient feature', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        message: { type: 'string', example: 'Feature added successfully' },
        status: { type: 'number', example: 200 },
      },
    },
  })
  @ApiResponse({ status: HttpStatus.UNPROCESSABLE_ENTITY, description: 'Validation error - Invalid input data' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized - Invalid or missing JWT token' })
  @HttpCode(HttpStatus.OK)
  async add(@Body() dto: CreateFeatureDto, @CurrentUser() user: User) {
    if (!user || !user.id) {
      throw new BadRequestException('Invalid user authentication');
    }
    return this.featureService.add(dto, user.id);
  }
}

