import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, ParseIntPipe, UseGuards } from '@nestjs/common';
import express from 'express';
import { CreateTemplateDto } from './dto/create-template.dto';
import { EditTemplateDto } from './dto/edit-template.dto';
import { AddToCommunityDto } from './dto/add-to-community.dto';
import { AddToLibraryDto } from './dto/add-to-library.dto';
import { AddToFavouriteDto } from './dto/add-to-favourite.dto';
import { TemplateVisibilityDto } from './dto/template-visibility.dto';
import { CreateTemplateRequestDto } from './dto/create-template-request.dto';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminTemplateService } from './admin-template.service';

@ApiTags('Template Management')
// @UseGuards(JwtAuthGuard, RolesGuard)
// @ApiBearerAuth()

@Controller('api/admin')
export class AdminTemplateController {
  constructor(private readonly admintemplate: AdminTemplateService) {}


  @Post("template/create")
  @ApiOperation({ summary: 'Create a template' })
  @ApiResponse({ status: 201, description: 'Template created' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  async create(@Body() dto: CreateTemplateDto,@Req() req: express.Request) {
    //console.log("__________---098765678")
     return await this.admintemplate.createTemplate(dto, req.user);
  }

  @Patch("template/update")
  @ApiOperation({ summary: 'Update a template' })
  @ApiResponse({ status: 200, description: 'Template updated' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  async update(@Body() dto: EditTemplateDto,@Req() req: express.Request) {
    return await this.admintemplate.editTemplate(dto, req.user);
  }

  @Delete('template/:id')
  @ApiOperation({ summary: 'Delete a template' })
  @ApiResponse({ status: 200, description: 'Template deleted' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  async remove(@Param('id', ParseIntPipe) id: number,@Req() req: express.Request) {
    return await this.admintemplate.deleteTemplate(parseInt(req.params.id));
  }

  @Post('template/add-community')
  @ApiOperation({ summary: 'Add a template to community' })
  @ApiResponse({ status: 200, description: 'Added to community' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  async addToCommunity(@Body() dto: AddToCommunityDto) {
    return await this.admintemplate.addToCommunity(dto);
  }

  @Get('template/community')
  @ApiOperation({ summary: 'List community templates' })
  @ApiResponse({ status: 200, description: 'Community templates fetched' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  async listCommunity() {
    return await this.admintemplate.getListOfCommunityTemplates();
  }

  @Get('template/accessible')
  @ApiOperation({ summary: 'Get accessible templates' })
  @ApiResponse({ status: 200, description: 'Accessible templates fetched' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  async getAccessibleTemplates(
    @Query('role') role: number,
    @Query('userId') userId: number,
    @Query('orgId') orgId: number,
    @Query('doctorSpeciality') doctorSpeciality: string,
    @Query('searchKey') searchKey?: string,
    @Query('requestedTemplate') requestedTemplate?: string,
  ) {
    const specialities = doctorSpeciality ? doctorSpeciality.split(',') : [];
    const data = await this.admintemplate.accessibleTemplates(
      role,
      userId,
      orgId,
      specialities,
      searchKey,
      requestedTemplate,
    );

    return { success: true, count: data.length, data };
  }

  @Get('template/access/summary')
  @ApiOperation({ summary: 'Get accessible templates summary' })
  @ApiResponse({ status: 200, description: 'Accessible templates summary fetched' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  async getAccessSummary(
    @Query('role') role: number,
    @Query('userId') userId: number,
    @Query('orgId') orgId: number,
    @Query('doctorSpeciality') doctorSpeciality: any,
    @Query('searchKey') searchKey?: string,
    @Query('requestedTemplate') requestedTemplate?: string,
  ) {
    return await this.admintemplate.accessibleTemplates(role, userId, orgId, doctorSpeciality, searchKey, requestedTemplate);
  }

  @Post('template/add-to-library')
  @ApiOperation({ summary: 'Add template to library' })
  @ApiResponse({ status: 200, description: 'Template added to library' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  async addToLibrary(@Body() dto: AddToLibraryDto,@Req() req: express.Request) {
    return await this.admintemplate.addToLibrary(dto, req.user);
  }

  @Post('template/add-to-favourites')
  @ApiOperation({ summary: 'Add template to favourites' })
  @ApiResponse({ status: 200, description: 'Template added to favourites' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  async addToFavourite(@Body() dto: AddToFavouriteDto,@Req() req: express.Request) {
      const user = req?.user;
    return await this.admintemplate.addToFavourite(dto, user);
  }

  @Get('template/favourites')
  @ApiOperation({ summary: 'Get favourite templates' })
  @ApiResponse({ status: 200, description: 'Favourite templates fetched' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  async getFavourites(@Req() req: express.Request) {
    return await this.admintemplate.getAllFavourites(req.user);
  }

  @Patch('template/visibility')
  @ApiOperation({ summary: 'Set template visibility' })
  @ApiResponse({ status: 200, description: 'Template visibility updated' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  async setVisibility(@Body() dto: TemplateVisibilityDto) {
    return await this.admintemplate.templateVisibility(dto);
  }

  @Get('template/preview/:templateId')
  @ApiOperation({ summary: 'Preview a template' })
  @ApiResponse({ status: 200, description: 'Template preview fetched' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  async preview(@Param('templateId', ParseIntPipe) templateId: number) {
    return await this.admintemplate.previewTemplate(templateId);
  }

  @Post('template/request')
  @ApiOperation({ summary: 'Create a template request' })
  @ApiResponse({ status: 200, description: 'Template request created' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  async createTemplateRequest(@Body() dto: CreateTemplateRequestDto,@Req() req: express.Request) {
    return await this.admintemplate.createTemplateRequest({ name: dto.name, description: dto.description ?? null, filePath: null }, req.user);
  }
}
