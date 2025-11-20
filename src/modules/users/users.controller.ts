import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Request,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../../entities/user.entity';
import { SaveOrUpdateFormSchemaDto } from './dto/form-schema.dto';

@ApiTags('Users')
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly usersService: UsersService) { }

  @Post()
  @Roles('admin')
  @ApiOperation({ summary: 'Create a new user' })
  @ApiResponse({ status: 201, description: 'User created successfully' })
  @ApiResponse({ status: 400, description: 'User already exists' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async create(@Body() createUserDto: CreateUserDto) {
    const existingUser = await this.usersService.findByEmail(createUserDto.email);
    if (existingUser) {
      throw new BadRequestException('User with this email already exists, Try another email');
    }
    return this.usersService.create(createUserDto);
  }

  @Get()
  @Roles('admin')
  @ApiOperation({ summary: 'Get all users with pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'role_id', required: false, type: Number })
  @ApiQuery({ name: 'state_id', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Users retrieved successfully' })
  async findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('role_id') role_id?: number,
    @Query('state_id') state_id?: number,
    @Query('search') search?: string,
  ) {
    return this.usersService.getUsersWithPagination(page, limit, {
      role_id,
      state_id,
      search,
    });
  }

  @Get('stats')
  @Roles('admin')
  @ApiOperation({ summary: 'Get users statistics' })
  @ApiResponse({ status: 200, description: 'Users statistics retrieved successfully' })
  async getStats() {
    return this.usersService.getUsersStats();
  }

  @Get('suspended')
  @Roles('admin')
  @ApiOperation({ summary: 'Get suspended users' })
  @ApiResponse({ status: 200, description: 'Suspended users retrieved successfully' })
  async getSuspendedUsers() {
    return this.usersService.getSuspendedUsers();
  }

  @Get('doctor-report')
  @Roles('admin')
  @ApiOperation({ summary: 'Get doctor report' })
  @ApiResponse({ status: 200, description: 'Doctor report retrieved successfully' })
  async getDoctorReport() {
    return this.usersService.getDoctorReport();
  }

  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({ status: 200, description: 'User profile retrieved successfully' })
  async getProfile(@CurrentUser() user: User) {
    return this.usersService.findOne(user.id);
  }

  @Get('dynamic-fields')
  @ApiOperation({ summary: 'Get dynamic fields for current user' })
  @ApiResponse({ status: 200, description: 'Dynamic fields retrieved successfully' })
  async getDynamicFields(@CurrentUser() user: User) {
    return this.usersService.getDynamicFields(user.id);
  }

  @Get(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Get user by ID' })
  @ApiResponse({ status: 200, description: 'User retrieved successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async findOne(@Param('id') id: string) {
    return this.usersService.findOne(+id);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update current user profile' })
  @ApiResponse({ status: 200, description: 'Profile updated successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async updateProfile(
    @CurrentUser() user: User,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.usersService.updateProfile(user.id, updateUserDto);
  }

  @Patch(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Update user by ID' })
  @ApiResponse({ status: 200, description: 'User updated successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(+id, updateUserDto);
  }

  @Patch(':id/suspend')
  @Roles('admin')
  @ApiOperation({ summary: 'Suspend user' })
  @ApiResponse({ status: 200, description: 'User suspended successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async suspendUser(
    @Param('id') id: string,
    @Body('reason') reason: string,
  ) {
    return this.usersService.suspendUser(+id, reason);
  }

  @Patch(':id/unsuspend')
  @Roles('admin')
  @ApiOperation({ summary: 'Unsuspend user' })
  @ApiResponse({ status: 200, description: 'User unsuspended successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async unsuspendUser(@Param('id') id: string) {
    return this.usersService.unsuspendUser(+id);
  }

  @Patch(':id/toggle-suspension')
  @Roles('admin')
  @ApiOperation({ summary: 'Toggle user suspension status' })
  @ApiResponse({ status: 200, description: 'User suspension status toggled successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async toggleSuspension(
    @Param('id') id: string,
    @CurrentUser() currentUser: User,
  ) {
    return this.usersService.toggleSuspension(+id, currentUser.id);
  }

  @Patch(':id/toggle-otp')
  @Roles('admin')
  @ApiOperation({ summary: 'Toggle OTP requirement for user' })
  @ApiResponse({ status: 200, description: 'OTP requirement toggled successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async toggleOtpRequirement(@Param('id') id: string) {
    return this.usersService.toggleOtpRequirement(+id);
  }

  @Patch(':id/verify-email')
  @Roles('admin')
  @ApiOperation({ summary: 'Verify user email' })
  @ApiResponse({ status: 200, description: 'Email verified successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async verifyEmail(@Param('id') id: string) {
    return this.usersService.verifyEmail(+id);
  }

  @Post('form-schema')
  @ApiOperation({ summary: 'Save or update form schema' })
  @ApiResponse({ status: 200, description: 'Form schema saved successfully' })
  async saveOrUpdateFormSchema(
    @CurrentUser() user: User,
    @Body() body: SaveOrUpdateFormSchemaDto,
  ) {
    return this.usersService.saveOrUpdateFormSchema(
      user.id,
      body.form_schema as unknown as SaveOrUpdateFormSchemaDto[] || [],
      body.fields_to_remove as unknown as string[] || [],
    );
  }

  @Delete(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Delete user' })
  @ApiResponse({ status: 200, description: 'User deleted successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async remove(@Param('id') id: string) {
    return this.usersService.remove(+id);
  }
}