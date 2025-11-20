import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AdminPromptService } from './admin-prompt.service';
import { AdminPromptListDto, CreatePromptDto, UpdatePromptDto } from './dto/admin-prompt.dto';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('admin')
@ApiTags('Prompt')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class AdminPromptController {
  constructor(private readonly service: AdminPromptService) {}

  @Post('prompts')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List prompts (paginated and filterable)' })
  @ApiBody({ type: AdminPromptListDto })
  @ApiResponse({ status: 200, description: 'Prompts listed successfully' })
  async list(@Body() dto: AdminPromptListDto, @Req() req: any) {
    return this.service.promptsList(dto, req.user);
  }

  @Get('prompts/:id')
  @ApiOperation({ summary: 'Get prompt by id' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Prompt fetched successfully' })
  async getOne(@Param('id') id: string, @Req() req: any) {
    return this.service.promptsList({}, req.user, Number(id));
    }

  @Post('prompts/add')
  @ApiOperation({ summary: 'Create a new prompt' })
  @ApiBody({ type: CreatePromptDto })
  @ApiResponse({ status: 200, description: 'Prompt created successfully' })
  async add(@Body() dto: CreatePromptDto, @Req() req: any) {
    return this.service.add(dto, req.user);
  }

  @Patch('prompts/update/:id')
  @ApiOperation({ summary: 'Update a prompt' })
  @ApiParam({ name: 'id', type: Number })
  @ApiBody({ type: UpdatePromptDto })
  @ApiResponse({ status: 200, description: 'Prompt updated successfully' })
  async update(@Param('id') id: string, @Body() dto: UpdatePromptDto, @Req() req: any) {
    return this.service.update(Number(id), dto, req.user);
  }

  @Delete('prompts/delete/:id')
  @ApiOperation({ summary: 'Delete a prompt' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Prompt deleted successfully' })
  async delete(@Param('id') id: string) {
    return this.service.delete(Number(id));
  }

  @Get('get-total')
  @ApiOperation({ summary: 'Get totals for dashboard' })
  @ApiResponse({ status: 200, description: 'Totals fetched successfully' })
  async getTotal(@Req() req: any) {
    return this.service.getTotal(req.user);
  }

  @Get('prompt-type')
  @ApiOperation({ summary: 'Get prompt type options' })
  @ApiResponse({ status: 200, description: 'Prompt types fetched successfully' })
  async getPromptType() {
    return this.service.getPromptType();
  }

  @Get('get-prompt-data')
  @ApiOperation({ summary: 'Get prompt data for current user' })
  @ApiResponse({ status: 200, description: 'Prompt data fetched successfully' })
  async getPromptData(@Req() req: any) {
    return this.service.getPromptData(req.user);
  }

  @Patch('prompts/toggle/:id')
  @ApiOperation({ summary: 'Toggle a prompt active state' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Prompt state toggled successfully' })
  async toggle(@Param('id') id: string) {
    return this.service.togglePrompt(Number(id));
  }
}
