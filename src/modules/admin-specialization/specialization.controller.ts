import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { CreateSpecializationDto, UpdateSpecializationDto, GetSpecializationsDto } from 'src/modules/admin-specialization/dto/specialization.dto';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SpecializationService } from './specialization.service';

@Controller('specializations')
@ApiTags('Specializations')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class SpecializationController {
  constructor(private readonly service: SpecializationService) {}

  @Post('add')
  @ApiOperation({ summary: 'Create a specialization' })
  @ApiBody({ type: CreateSpecializationDto })
  @ApiResponse({ status: 200, description: 'Specialization added successfully' })
  async add(@Body() dto: CreateSpecializationDto) {
    return this.service.add(dto);
  }

  @Patch('update/:id')
  @ApiOperation({ summary: 'Update a specialization' })
  @ApiParam({ name: 'id', type: Number })
  @ApiBody({ type: UpdateSpecializationDto })
  @ApiResponse({ status: 200, description: 'Specialization updated successfully' })
  async update(@Param('id') id: string, @Body() dto: UpdateSpecializationDto) {
    return this.service.update(Number(id), dto);
  }

  @Post()
  @ApiOperation({ summary: 'List specializations' })
  @ApiResponse({ status: 200, description: 'Specializations fetched successfully' })
  async list(@Query() q: GetSpecializationsDto, @Req() req: any) {
    return this.service.getSpecializations(q, req.user);
  }

  @Post(':id')
  @ApiOperation({ summary: 'Fetch specialization by id' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Specialization fetched successfully' })
  async getById(@Query() q: GetSpecializationsDto, @Req() req: any, @Param('id') id: string) {
    return this.service.getSpecializations(q, req.user, Number(id));
  }

  @Delete('delete/:id')
  @ApiOperation({ summary: 'Delete a specialization' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Specialization deleted successfully' })
  async delete(@Param('id') id: string) {
    return this.service.destroy(Number(id));
  }

  @Patch('toggle/:id')
  @ApiOperation({ summary: 'Toggle a specialization active state' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Specialization state toggled successfully' })
  async toggle(@Param('id') id: string) {
    return this.service.toggleSpecialization(Number(id));
  }
}
