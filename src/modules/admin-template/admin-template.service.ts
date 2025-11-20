import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { CreateTemplateDto } from './dto/create-template.dto';
import { EditTemplateDto } from './dto/edit-template.dto';
import { AddToCommunityDto } from './dto/add-to-community.dto';
import { GetSpecificCommunityTemplateDto } from './dto/get-specific-community-template.dto';
import { GetTemplateAccessQueryDto } from './dto/get-template-access.query.dto';
import { GetSummaryTemplateAccessQueryDto } from './dto/get-summary-template-access.query.dto';
import { AddToLibraryDto } from './dto/add-to-library.dto';
import { AddToFavouriteDto } from './dto/add-to-favourite.dto';
import { TemplateVisibilityDto } from './dto/template-visibility.dto';
import { Template } from 'src/entities/template.entity';
import { UserTemplateAccess } from '../../entities/user-template-access.entity';
import { User } from 'src/entities/user.entity';
import { Brackets, DeepPartial, In, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { MailService } from 'src/modules/auth/services/mail.service';



@Injectable()
export class AdminTemplateService {
  constructor(
    @InjectRepository(Template)
    private readonly templatesRepo: Repository<Template>,
    @InjectRepository(UserTemplateAccess)
    private readonly userTemplateAccessRepo: Repository<UserTemplateAccess>,
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
    private readonly mailService: MailService
  ) {

  }

  private computeOrgId(user: any): number {
    return user.created_by_id ?? user.id;
  }

  async createTemplate(dto: CreateTemplateDto, user: any): Promise<any> {
    try {
      const templateType = dto.template_type === 'draft' ? null : dto.template_type;
      const isDraft = !!dto.is_draft;

      const template = this.templatesRepo.create({
        name: dto.name,
        content: dto.content ?? null,
        template_type: templateType ?? null,
        created_by: user.id,
        status: isDraft ? 'draft' : null,
        is_active: isDraft ? false : true,
        is_web_extension: !!dto.is_web_extension,
      } as DeepPartial<Template>);

      await this.templatesRepo.save(template);
      switch (dto.template_type) {
        case 'global':
          await this.userTemplateAccessRepo.save(
            this.userTemplateAccessRepo.create({
              template_id: template.id,
              access_type: 'all',
              visibility_to: undefined,
              restricted_to: undefined,
            } as DeepPartial<UserTemplateAccess>)
          );
          break;
        case 'organisation':
          await this.userTemplateAccessRepo.save(
            this.userTemplateAccessRepo.create({ 
              template_id: template.id,
              organisations: dto.organisations?.length ? dto.organisations : undefined,
              specialities: dto.specialities?.length ? dto.specialities : undefined,
              visibility_type: dto.visibility_to?.length ? 'restricted' : 'all',
              visibility_to: dto.visibility_to?.length ? dto.visibility_to : undefined,
              restricted_to: dto.restricted_to?.length ? dto.restricted_to : undefined,
            } as DeepPartial<UserTemplateAccess>)
          );
          break;
        case 'speciality':

          await this.userTemplateAccessRepo.save(
            this.userTemplateAccessRepo.create({
              template_id: template.id,
              specialities: dto.specialities?.length ? dto.specialities : undefined,
              visibility_type: dto.visibility_to?.length ? 'restricted' : 'all',
              visibility_to: dto.visibility_to?.length ? dto.visibility_to : undefined,
              restricted_to: dto.restricted_to?.length ? dto.restricted_to : undefined,
            } as DeepPartial<UserTemplateAccess>)
          );
          break;
        case 'doctor':
          await this.userTemplateAccessRepo.save(
            this.userTemplateAccessRepo.create({
              template_id: template.id,
              visibility_type: 'restricted',
              visibility_to: dto.visibility_to?.length ? dto.visibility_to : undefined,
              restricted_to: dto.restricted_to?.length ? dto.restricted_to : undefined,
            } as DeepPartial<UserTemplateAccess>)
          );
          break;
        default:
          await this.userTemplateAccessRepo.save(
            this.userTemplateAccessRepo.create({ template_id: template.id } as DeepPartial<UserTemplateAccess>)
          );
      }

      return {success: true, data: template};
    } catch (error) {
      console.log(error, "___________________________errro is herfe****")
      throw error;
    }
  }

  async editTemplate(dto: EditTemplateDto, user: any): Promise<any> {
    console.log("_________________________--567890-")
    try {
      const template = await this.templatesRepo.findOne({ where: { id: dto.template_id } });
    if (!template) {
      return {success: false, message: 'Template not found'}
    }

    const toUpdate: any = {};
    if (dto.name !== undefined) toUpdate.name = dto.name ?? null;
    if (dto.content !== undefined) toUpdate.content = dto.content ?? null;
    if (dto.template_type !== undefined) toUpdate.template_type = dto.template_type ?? null;
    if (dto.is_active !== undefined) toUpdate.is_active = !!dto.is_active;
    if (dto.is_web_extension !== undefined) toUpdate.is_web_extension = !!dto.is_web_extension;
    if (dto.is_draft !== undefined) {
      toUpdate.status = dto.is_draft ? 'draft' : null;
      toUpdate.is_active = dto.is_draft ? false : true;
    }
    toUpdate.created_by = user.id;

    if (dto.status !== undefined) toUpdate.status = dto.status;

    await this.templatesRepo.update(dto.template_id, toUpdate);

    const accessUpdate: any = {};
    if (dto.specialities !== undefined) accessUpdate.specialities = dto.specialities?.length ? dto.specialities : null;
    if (dto.organisations !== undefined) accessUpdate.organisations = dto.organisations?.length ? dto.organisations : null;
    if (dto.visibility_to !== undefined) accessUpdate.visibility_to = dto.visibility_to?.length ? dto.visibility_to : null;
    if (dto.restricted_to !== undefined) accessUpdate.restricted_to = dto.restricted_to?.length ? dto.restricted_to : null;

    if (dto.template_type === 'global') {
      accessUpdate.specialities = null;
      accessUpdate.organisations = null;
      accessUpdate.visibility_to = null;
      accessUpdate.visibility_type = 'all';
    } else {
      if (dto.visibility_type !== undefined) {
        accessUpdate.visibility_type = dto.visibility_to?.length ? 'restricted' : 'all';
      }
    }

    if (Object.keys(accessUpdate).length) {
      await this.userTemplateAccessRepo.update({ template_id: dto.template_id }, accessUpdate);
    }

    const updated = await this.templatesRepo.findOne({ where: { id: dto.template_id } });

    if (updated?.status !== 'draft' && updated?.status === 'ready_to_publish') {
      const access = await this.userTemplateAccessRepo.findOne({ where: { template_id: updated.id } });
      let linked: { email: string | null; name: string }[] = [];
      if (access?.visibility_type === 'restricted' && Array.isArray(access.visibility_to) && access.visibility_to.length) {
        const ids = access.visibility_to.map((x: any) => Number(x)).filter(Boolean);
        if (ids.length) {
          const users = await this.usersRepo.find({ where: { id: In(ids) } });
          linked = users.map((u) => ({ email: u.email, name: u.full_name }));
        }
      }
      for (const u of linked) {
        await this.mailService.templatePublishedNotify(u.email ?? '', u.name);
      }
      await this.templatesRepo.update(updated.id, { status: 'published' });
      
    }

    await this.templatesRepo.findOne({ where: { id: dto.template_id } });
    return {success: true, data: updated};

    } catch (error) {
      console.log(error,"__________________________________error is here--------------->>>>>>>>>")
      throw error;
    }
  }

  async deleteTemplate(templateId: number): Promise<any> {
    try {
      let checkTemplateExist = await this.templatesRepo.findOne({ where: { id: templateId } });
      if (!checkTemplateExist) {
        throw new NotFoundException(`Template with ID ${templateId} not found`);
      }

      // Delete dependent access rows first to satisfy FK constraint, then delete template
      await this.userTemplateAccessRepo.delete({ template_id: templateId });
     await this.templatesRepo.delete(templateId);
     return {success: true, data: checkTemplateExist};
    } catch (error) {
      throw error;
    }
  }

  async addToCommunity(dto: AddToCommunityDto): Promise<{success: boolean; data: any}> {
    // Find template by ID
    const template = await this.templatesRepo.findOne({ where: { id: dto.template_id } });

    if (!template) {
      throw new NotFoundException(`Template with ID ${dto.template_id} not found`);
    }

    // Update field
    template.template_type = dto.template_type;

    // Save changes
    const result = await this.templatesRepo.save(template);

    return {success: true, data: result};
  }

  async getListOfCommunityTemplates(): Promise<any> {
    const templates = await this.templatesRepo.find(); // fetch all data
    //const communityTemplates = templates.filter((template) => template.templateType === 'community');

    return {success: true, data: templates};
  }


  async addToLibrary(dto: AddToLibraryDto, user: any): Promise<{ success: boolean; message: string; status: number }> {
    try {
      // 1️⃣ Check if template exists
      const template = await this.templatesRepo.findOne({
        where: { id: dto.template_id },
      });

      if (!template) {
        return {
          success: false,
          message: 'Template not found',
          status: HttpStatus.NOT_FOUND,
        };
      }

      // 2️⃣ Check if record already exists in user's library
      const existingAccess = await this.userTemplateAccessRepo.findOne({
        where: { template_id: dto.template_id, user_id: user.id, access_type: 'copy' },
      });

      if (existingAccess) {
        return {
          success: true,
          message: 'Template already in your library',
          status: HttpStatus.OK,
        };
      }

      // 3️⃣ Create new library entry
      const newAccess = this.userTemplateAccessRepo.create({
        template_id: dto.template_id,
        user_id: user.id,
        access_type: 'copy',
        favorite: false,
      } as DeepPartial<UserTemplateAccess>);

      const saved = await this.userTemplateAccessRepo.save(newAccess);

      return {
        success: !!saved,
        message: saved
          ? 'Template added to library successfully'
          : 'Unable to add template to library',
        status: saved ? HttpStatus.OK : HttpStatus.INTERNAL_SERVER_ERROR,
      };
    } catch (error) {
      throw error;
    }
  }

  async addToFavourite(dto: AddToFavouriteDto, user: any): Promise<{ success: boolean; message: string; status: number} | any> {
    const { template_id } = dto;

    try {
      // 1️⃣ Check if template exists
      const template = await this.templatesRepo.findOne({
        where: { id: template_id },
      });

      if (!template) {
        return {
          success: false,
          message: 'Template not found',
          status: HttpStatus.NOT_FOUND,
        };
      }

      // 2️⃣ Check if already favorited
      const existing = await this.userTemplateAccessRepo.findOne({
        where: { template_id: template_id, user_id: user.id },
      }); 

      if (existing && existing.favorite) {
        return {
          success: true,
          message: 'Template already in your favorites',
          status: HttpStatus.OK,
        };
      }

      // 3️⃣ Update existing entry or create new favorite entry
      if (existing) {
        existing.favorite = true;
        existing.access_type = 'favorite';
        const saved = await this.userTemplateAccessRepo.save(existing);
        return {
          success: !!saved,
          data: saved,
          message: saved
            ? 'Template added to favorites successfully'
            : 'Unable to add template to favorites',
          status: saved ? HttpStatus.OK : HttpStatus.INTERNAL_SERVER_ERROR,
        };
      }

      // 4️⃣ Create new favorite entry
      const favoriteEntry = this.userTemplateAccessRepo.create({
        template_id: template_id,
        user_id: user.id,
        access_type: 'favorite',
        favorite: true,
      } as DeepPartial<UserTemplateAccess>);

      const saved = await this.userTemplateAccessRepo.save(favoriteEntry);

      return {
        success: !!saved,
        data: saved,
        message: saved
          ? 'Template added to favorites successfully'
          : 'Unable to add template to favorites',
        status: saved ? HttpStatus.OK : HttpStatus.INTERNAL_SERVER_ERROR,
      };
    } catch (error) {
      throw error;
    }
  }

  async getAllFavourites(user: any): Promise<any> {
     const favourites = await this.userTemplateAccessRepo.find({
        where: {
          user_id: user.id,
          favorite: true,
        },
        relations: ['template'], // like Laravel's with('template')
      });

      return {success: true, count: favourites.length, data: favourites};
  }

  async templateVisibility(dto: TemplateVisibilityDto): Promise<any> {
    await this.templatesRepo.update(dto.template_id, { is_active: dto.is_active });
    const data = await this.templatesRepo.findOne({ where: { id: dto.template_id } });
    return {success: true, data: data};
  }

  async previewTemplate(templateId: number): Promise<any> {
    const data = await this.previewTemplateView(templateId);
    return {success: true, data: data};
  }

  async createTemplateRequest(input: { name: string; description?: string | null; filePath?: string | null }, user: any, opts?: { roleIsDoctor?: boolean; specializationIds?: number[]; visibilityToUserIds?: number[] }): Promise<any> {
    try {
      const roleIsDoctor = !!opts?.roleIsDoctor;

    // Create and persist Template with correct entity property names (snake_case)
    const template = this.templatesRepo.create({
      template_type: roleIsDoctor ? 'doctor' : 'organisation',
      name: input.name,
      file_name: input.filePath ? input.filePath.split('/').pop() : undefined,
      is_active: false,
      status: 'todo',
    } as DeepPartial<Template>);

    const savedTemplate = await this.templatesRepo.save(template);

    // Create and persist access record with correct property names
    const access = this.userTemplateAccessRepo.create({
      template_id: savedTemplate.id,
      visibility_type: roleIsDoctor ? 'restricted' : 'all',
      visibility_to: roleIsDoctor ? (opts?.visibilityToUserIds ?? [user.id]) : undefined,
      organisations: user.created_by_id ? [user.created_by_id] : undefined,
      specialities: opts?.specializationIds ?? undefined,
    } as DeepPartial<UserTemplateAccess>);

    await this.userTemplateAccessRepo.save(access);

    await this.mailService.sendTemplateRequest({
      email: user.email ?? '',
      name: user.full_name ?? '',
      filePath: input.filePath ?? null,
    });

    return {success: true, data: savedTemplate};
    } catch (error) {
      console.log(error,"error")
      throw error;
    }
  }

  async accessibleTemplates(role: number,userId: number,orgId: number,doctorSpeciality: string[] = [],searchKey?: string,requestedTemplate?: string) {
    const qb = this.templatesRepo.createQueryBuilder('template')
      .leftJoin('user_template_access', 'access', 'access.template_id = template.id');

    // --- Role-based filters ---
    switch (role) {
      case 0: // Admin: all templates
        break;

      case 1: // Organization Role
        qb.where('template.is_active = :active', { active: true })
          .andWhere('template.is_web_extension = :web', { web: false })
          .andWhere(
            new Brackets((qb1) => {
              qb1
                .where('template.template_type = :type', { type: 'organisation' })
                .andWhere(
                  `JSON_CONTAINS(access.organisations, :orgId, '$')`,
                  { orgId: orgId.toString() },
                );
            }),
          );
        break;

      case 2: // Doctor Role
        qb.where('template.is_active = :active', { active: true })
          .andWhere('template.is_web_extension = :web', { web: false })
          .andWhere(
            new Brackets((outer) => {
              // Global templates not restricted to user
              outer
                .where('template.template_type = :global', { global: 'global' })
                .andWhere(
                  `NOT JSON_CONTAINS(access.restricted_to, :userId, '$')`,
                  { userId: userId.toString() },
                )
                // Org templates visible to doctor
                .orWhere(
                  new Brackets((q2) => {
                    q2.where(
                      `JSON_CONTAINS(access.organisations, :orgId, '$')`,
                      { orgId: orgId.toString() },
                    )
                      .andWhere(`access.visibility_type = 'all'`)
                      .andWhere(
                        new Brackets((q3) => {
                          q3.where(`access.specialities IS NULL`)
                            .orWhere(`JSON_LENGTH(access.specialities) = 0`);

                          if (doctorSpeciality?.length) {
                            doctorSpeciality.forEach((speciality) => {
                              q3.orWhere(
                                `JSON_CONTAINS(access.specialities, :speciality, '$')`,
                                { speciality },
                              );
                            });
                          }
                        }),
                      )
                      // Visible only to specific doctor
                      .orWhere(
                        `JSON_CONTAINS(access.visibility_to, :userId, '$')`,
                        { userId: userId.toString() },
                      );
                  }),
                );
            }),
          );
        break;
    }

    // --- Search Filter ---
    if (searchKey) {
      qb.andWhere(
        new Brackets((q) => {
          q.where('template.name LIKE :key', { key: `%${searchKey}%` })
            .orWhere('template.template_type LIKE :key', { key: `%${searchKey}%` });
        }),
      );
    }

    // --- Requested Templates ---
    if (requestedTemplate === 'true') {
      qb.andWhere('template.file_name IS NOT NULL')
        .andWhere('template.status = :status', { status: 'todo' });
    }

    return qb.getMany();
  }

   async previewTemplateView(templateId: number) {
    try {
      // Fetch template by ID (similar to where('id', $templateId)->get())
      const templates = await this.templatesRepo.find({
        where: { id: templateId },
      });

      return templates.length > 0
        ? templates
        : { message: 'No template found', status: 404 };
    } catch (error) {
      return {
        message: 'Error fetching template preview',
        error: error.message,
        status: 500,
      };
    }
  }

}


