import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { HttpStatus, NotFoundException } from '@nestjs/common';
import { AdminTemplateService } from './admin-template.service';
import { Template } from 'src/entities/template.entity';
import { UserTemplateAccess } from 'src/entities/user-template-access.entity';
import { User } from 'src/entities/user.entity';
import { MailService } from 'src/modules/auth/services/mail.service';

describe('AdminTemplateService', () => {
  let service: AdminTemplateService;
  let templatesRepo: jest.Mocked<Repository<Template>>;
  let userTemplateAccessRepo: jest.Mocked<Repository<UserTemplateAccess>>;
  let usersRepo: jest.Mocked<Repository<User>>;
  let mailService: jest.Mocked<MailService>;

  const mockTemplate: Template = {
    id: 1,
    name: 'Test Template',  
    is_draft: false,
    is_web_extension: false,
    status: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    clinical_notes: '',
    user_template_accesses: [],
  } as unknown as Template;

  const mockUser: any = {
    id: 1,
    email: 'test@example.com',
    full_name: 'Test User',
    created_by_id: null,
  };

  const mockUserTemplateAccess: UserTemplateAccess = {
    id: 1,
    template_id: 1,
    user_id: 1,
    access_type: 'all',
    visibility_type: 'all',
    favorite: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as UserTemplateAccess;

  const mockQueryBuilder = {
    leftJoin: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
  } as unknown as SelectQueryBuilder<Template>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminTemplateService,
        {
          provide: getRepositoryToken(Template),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(UserTemplateAccess),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            find: jest.fn(),
          },
        },
        {
          provide: MailService,
          useValue: {
            templatePublishedNotify: jest.fn(),
            sendTemplateRequest: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AdminTemplateService>(AdminTemplateService);
    templatesRepo = module.get(getRepositoryToken(Template));
    userTemplateAccessRepo = module.get(getRepositoryToken(UserTemplateAccess));
    usersRepo = module.get(getRepositoryToken(User));
    mailService = module.get(MailService);

    jest.clearAllMocks();
  });

  describe('createTemplate', () => {
    it('should create a global template successfully', async () => {
      const dto = {
        name: 'Global Template',
        createdById: 1,
        template_type: 'global',
        is_draft: false,
        is_web_extension: false,
      } as any;

      const createdTemplate = { ...mockTemplate, ...dto, id: 1 };
      templatesRepo.create.mockReturnValue(createdTemplate as Template);
      templatesRepo.save.mockResolvedValue(createdTemplate as Template);
      userTemplateAccessRepo.create.mockReturnValue(mockUserTemplateAccess as UserTemplateAccess);
      userTemplateAccessRepo.save.mockResolvedValue(mockUserTemplateAccess as UserTemplateAccess);

      const result = await service.createTemplate(dto, mockUser);

      expect(templatesRepo.create).toHaveBeenCalled();
      expect(templatesRepo.save).toHaveBeenCalled();
      expect(userTemplateAccessRepo.create).toHaveBeenCalledWith({
        template_id: createdTemplate.id,
        access_type: 'all',
        visibility_to: undefined,
        restricted_to: undefined,
      });
      expect(result.success).toBe(true);
      expect(result.data).toEqual(createdTemplate);
    });

    it('should create an organisation template with access settings', async () => {
      const dto = {
        name: 'Org Template',
        createdById: 1,
        template_type: 'organisation',
        organisations: [1, 2],
        specialities: [10, 20],
        visibility_to: [100],
        restricted_to: [200],
        is_draft: false,
        is_web_extension: false,
      } as any;

      const createdTemplate = { ...mockTemplate, ...dto, id: 1 };
      templatesRepo.create.mockReturnValue(createdTemplate as Template);
      templatesRepo.save.mockResolvedValue(createdTemplate as Template);
      userTemplateAccessRepo.create.mockReturnValue(mockUserTemplateAccess as UserTemplateAccess);
      userTemplateAccessRepo.save.mockResolvedValue(mockUserTemplateAccess as UserTemplateAccess);

      const result = await service.createTemplate(dto, mockUser);

      expect(userTemplateAccessRepo.create).toHaveBeenCalledWith({
        template_id: createdTemplate.id,
        organisations: dto.organisations,
        specialities: dto.specialities,
        visibility_type: 'restricted',
        visibility_to: dto.visibility_to,
        restricted_to: dto.restricted_to,
      });
      expect(result.success).toBe(true);
    });

    it('should create a speciality template', async () => {
      const dto = {
        name: 'Speciality Template',
        createdById: 1,
        template_type: 'speciality',
        specialities: [10],
        visibility_to: [100],
        is_draft: false,
        is_web_extension: false,
      } as any;

      const createdTemplate = { ...mockTemplate, ...dto, id: 1 };
      templatesRepo.create.mockReturnValue(createdTemplate as Template);
      templatesRepo.save.mockResolvedValue(createdTemplate as Template);
      userTemplateAccessRepo.create.mockReturnValue(mockUserTemplateAccess as UserTemplateAccess);
      userTemplateAccessRepo.save.mockResolvedValue(mockUserTemplateAccess as UserTemplateAccess);

      const result = await service.createTemplate(dto, mockUser);

      expect(userTemplateAccessRepo.create).toHaveBeenCalledWith({
        template_id: createdTemplate.id,
        specialities: dto.specialities,
        visibility_type: 'restricted',
        visibility_to: dto.visibility_to,
        restricted_to: undefined,
      });
      expect(result.success).toBe(true);
    });

    it('should create a doctor template', async () => {
      const dto = {
        name: 'Doctor Template',
        createdById: 1,
        template_type: 'doctor',
        visibility_to: [100],
        restricted_to: [200],
        is_draft: false,
        is_web_extension: false,
      } as any;

      const createdTemplate = { ...mockTemplate, ...dto, id: 1 };
      templatesRepo.create.mockReturnValue(createdTemplate as Template);
      templatesRepo.save.mockResolvedValue(createdTemplate as Template);
      userTemplateAccessRepo.create.mockReturnValue(mockUserTemplateAccess as UserTemplateAccess);
      userTemplateAccessRepo.save.mockResolvedValue(mockUserTemplateAccess as UserTemplateAccess);

      const result = await service.createTemplate(dto, mockUser);

      expect(userTemplateAccessRepo.create).toHaveBeenCalledWith({
        template_id: createdTemplate.id,
        visibility_type: 'restricted',
        visibility_to: dto.visibility_to,
        restricted_to: dto.restricted_to,
      });
      expect(result.success).toBe(true);
    });

    it('should create a draft template', async () => {
      const dto = {
        name: 'Draft Template',
        createdById: 1,
        template_type: 'draft',
        is_draft: true,
        is_web_extension: false,
      } as any;

      const createdTemplate = { ...mockTemplate, ...dto, status: 'draft', is_active: false, template_type: undefined };
      templatesRepo.create.mockReturnValue(createdTemplate as Template);
      templatesRepo.save.mockResolvedValue(createdTemplate as Template);
      userTemplateAccessRepo.create.mockReturnValue(mockUserTemplateAccess as UserTemplateAccess);
      userTemplateAccessRepo.save.mockResolvedValue(mockUserTemplateAccess as UserTemplateAccess);

      const result = await service.createTemplate(dto, mockUser);

      expect(templatesRepo.create).toHaveBeenCalledWith({
        name: dto.name,
        content: null,
        template_type: null,
        created_by: mockUser.id,
        status: 'draft',
        is_active: false,
        is_web_extension: false,
      });
      expect(result.success).toBe(true);
    });

    it('should create template with default access when type is not specified', async () => {
      const dto = {
        name: 'Default Template',
        createdById: 1,
        is_draft: false,
        is_web_extension: false,
      } as any;

      const createdTemplate = { ...mockTemplate, ...dto, id: 1 };
      templatesRepo.create.mockReturnValue(createdTemplate as Template);
      templatesRepo.save.mockResolvedValue(createdTemplate as Template);
      userTemplateAccessRepo.create.mockReturnValue(mockUserTemplateAccess as UserTemplateAccess);
      userTemplateAccessRepo.save.mockResolvedValue(mockUserTemplateAccess as UserTemplateAccess);

      const result = await service.createTemplate(dto, mockUser);

      expect(userTemplateAccessRepo.create).toHaveBeenCalledWith({
        template_id: createdTemplate.id,
      });
      expect(result.success).toBe(true);
    });

    it('should handle empty arrays for access settings', async () => {
      const dto = {
        name: 'Template',
        createdById: 1,
        template_type: 'organisation',
        organisations: [],
        specialities: [],
        visibility_to: [],
        is_draft: false,
        is_web_extension: false,
      } as any;

      const createdTemplate = { ...mockTemplate, ...dto, id: 1 };
      templatesRepo.create.mockReturnValue(createdTemplate as Template);
      templatesRepo.save.mockResolvedValue(createdTemplate as Template);
      userTemplateAccessRepo.create.mockReturnValue(mockUserTemplateAccess as UserTemplateAccess);
      userTemplateAccessRepo.save.mockResolvedValue(mockUserTemplateAccess as UserTemplateAccess);

      await service.createTemplate(dto, mockUser);

      expect(userTemplateAccessRepo.create).toHaveBeenCalledWith({
        template_id: createdTemplate.id,
        organisations: undefined,
        specialities: undefined,
        visibility_type: 'all',
        visibility_to: undefined,
        restricted_to: undefined,
      });
    });

    it('should handle errors and rethrow them', async () => {
      const dto = {
        name: 'Error Template',
        createdById: 1,
        is_draft: false,
        is_web_extension: false,
      } as any;

      templatesRepo.create.mockImplementation(() => {
        throw new Error('Database error');
      });

      await expect(service.createTemplate(dto, mockUser)).rejects.toThrow('Database error');
    });
  });

  describe('editTemplate', () => {
    it('should update template successfully', async () => {
      const dto = {
        template_id: 1,
        name: 'Updated Template',
        content: 'Updated content',
        is_active: true,
      };

      templatesRepo.findOne.mockResolvedValue(mockTemplate as Template);
      templatesRepo.update.mockResolvedValue({ affected: 1 } as any);
      templatesRepo.findOne.mockResolvedValueOnce(mockTemplate as Template).mockResolvedValueOnce({ ...mockTemplate, ...dto } as Template);

      const result = await service.editTemplate(dto, mockUser);

      expect(templatesRepo.findOne).toHaveBeenCalledWith({ where: { id: dto.template_id } });
      expect(templatesRepo.update).toHaveBeenCalledWith(dto.template_id, {
        name: dto.name,
        content: dto.content,
        is_active: dto.is_active,
        created_by: mockUser.id,
      });
      expect(result.success).toBe(true);
    });

    it('should return error when template not found', async () => {
      const dto = {
        template_id: 999,
        name: 'Updated Template',
      };

      templatesRepo.findOne.mockResolvedValue(null);

      const result = await service.editTemplate(dto, mockUser);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Template not found');
    });

    it('should update access settings when provided', async () => {
      const dto = {
        template_id: 1,
        specialities: [10, 20],
        organisations: [1, 2],
        visibility_to: [100],
        restricted_to: [200],
      };

      templatesRepo.findOne.mockResolvedValue(mockTemplate as Template);
      templatesRepo.update.mockResolvedValue({ affected: 1 } as any);
      userTemplateAccessRepo.update.mockResolvedValue({ affected: 1 } as any);

      await service.editTemplate(dto, mockUser);

      expect(userTemplateAccessRepo.update).toHaveBeenCalledWith(
        { template_id: dto.template_id },
        {
          specialities: dto.specialities,
          organisations: dto.organisations,
          visibility_to: dto.visibility_to,
          restricted_to: dto.restricted_to,
        },
      );
    });

    it('should reset access settings when template_type is global', async () => {
      const dto = {
        template_id: 1,
        template_type: 'global' as const,
        specialities: [10],
        organisations: [1],
      } as any;

      templatesRepo.findOne.mockResolvedValue(mockTemplate as Template);
      templatesRepo.update.mockResolvedValue({ affected: 1 } as any);
      userTemplateAccessRepo.update.mockResolvedValue({ affected: 1 } as any);

      await service.editTemplate(dto, mockUser);

      expect(userTemplateAccessRepo.update).toHaveBeenCalledWith(
        { template_id: dto.template_id },
        {
          specialities: null,
          organisations: null,
          visibility_to: null,
          visibility_type: 'all',
        },
      );
    });

    it('should handle draft status update', async () => {
      const dto = {
        template_id: 1,
        is_draft: true,
      };

      templatesRepo.findOne.mockResolvedValue(mockTemplate as Template);
      templatesRepo.update.mockResolvedValue({ affected: 1 } as any);

      await service.editTemplate(dto, mockUser);

      expect(templatesRepo.update).toHaveBeenCalledWith(dto.template_id, {
        status: 'draft',
        is_active: false,
        created_by: mockUser.id,
      });
    });

    it('should send email notifications when status changes to ready_to_publish', async () => {
      const dto = {
        template_id: 1,
        status: 'ready_to_publish' as const,
      } as any;

      const updatedTemplate = { ...mockTemplate, status: 'ready_to_publish' };
      const access = {
        ...mockUserTemplateAccess,
        visibility_type: 'restricted',
        visibility_to: [1, 2],
      };
      const mockUsers = [
        { id: 1, email: 'user1@example.com', full_name: 'User 1' },
        { id: 2, email: 'user2@example.com', full_name: 'User 2' },
      ];

      templatesRepo.findOne
        .mockResolvedValueOnce(mockTemplate as Template)
        .mockResolvedValueOnce(updatedTemplate as Template)
        .mockResolvedValueOnce(updatedTemplate as Template);
      templatesRepo.update.mockResolvedValue({ affected: 1 } as any);
      userTemplateAccessRepo.findOne.mockResolvedValue(access as UserTemplateAccess);
      usersRepo.find.mockResolvedValue(mockUsers as User[]);
      mailService.templatePublishedNotify.mockResolvedValue(undefined);

      await service.editTemplate(dto, mockUser);

      expect(mailService.templatePublishedNotify).toHaveBeenCalledTimes(2);
      expect(mailService.templatePublishedNotify).toHaveBeenCalledWith('user1@example.com', 'User 1');
      expect(mailService.templatePublishedNotify).toHaveBeenCalledWith('user2@example.com', 'User 2');
      expect(templatesRepo.update).toHaveBeenCalledWith(updatedTemplate.id, { status: 'published' });
    });

    it('should not send emails when visibility_type is not restricted', async () => {
      const dto = {
        template_id: 1,
        status: 'ready_to_publish' as const,
      } as any;

      const updatedTemplate = { ...mockTemplate, status: 'ready_to_publish' };
      const access = {
        ...mockUserTemplateAccess,
        visibility_type: 'all',
      };

      templatesRepo.findOne
        .mockResolvedValueOnce(mockTemplate as Template)
        .mockResolvedValueOnce(updatedTemplate as Template)
        .mockResolvedValueOnce(updatedTemplate as Template);
      templatesRepo.update.mockResolvedValue({ affected: 1 } as any);
      userTemplateAccessRepo.findOne.mockResolvedValue(access as UserTemplateAccess);

      await service.editTemplate(dto, mockUser);

      expect(mailService.templatePublishedNotify).not.toHaveBeenCalled();
    });

    it('should handle null values in update', async () => {
      const dto = {
        template_id: 1,
        name: undefined,
        content: undefined,
      } as any;

      templatesRepo.findOne.mockResolvedValue(mockTemplate as Template);
      templatesRepo.update.mockResolvedValue({ affected: 1 } as any);

      await service.editTemplate(dto, mockUser);

      expect(templatesRepo.update).toHaveBeenCalledWith(dto.template_id, {
        name: undefined,
        content: undefined,
        created_by: mockUser.id,
      });
    });

    it('should handle errors and rethrow them', async () => {
      const dto = {
        template_id: 1,
        name: 'Updated',
      };

      templatesRepo.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.editTemplate(dto, mockUser)).rejects.toThrow('Database error');
    });
  });

  describe('deleteTemplate', () => {
    it('should delete template successfully', async () => {
      const templateId = 1;

      templatesRepo.findOne.mockResolvedValue(mockTemplate as Template);
      userTemplateAccessRepo.delete.mockResolvedValue({ affected: 1 } as any);
      templatesRepo.delete.mockResolvedValue({ affected: 1 } as any);

      const result = await service.deleteTemplate(templateId);

      expect(templatesRepo.findOne).toHaveBeenCalledWith({ where: { id: templateId } });
      expect(userTemplateAccessRepo.delete).toHaveBeenCalledWith({ template_id: templateId });
      expect(templatesRepo.delete).toHaveBeenCalledWith(templateId);
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockTemplate);
    });

    it('should throw NotFoundException when template not found', async () => {
      const templateId = 999;

      templatesRepo.findOne.mockResolvedValue(null);

      await expect(service.deleteTemplate(templateId)).rejects.toThrow(
        new NotFoundException(`Template with ID ${templateId} not found`),
      );
    });

    it('should handle errors and rethrow them', async () => {
      const templateId = 1;

      templatesRepo.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.deleteTemplate(templateId)).rejects.toThrow('Database error');
    });
  });

  describe('addToCommunity', () => {
    it('should add template to community successfully', async () => {
      const dto = {
        template_id: 1,
        template_type: 'community',
      };

      const updatedTemplate = { ...mockTemplate, template_type: 'community' };
      templatesRepo.findOne.mockResolvedValue(mockTemplate as Template);
      templatesRepo.save.mockResolvedValue(updatedTemplate as Template);

      const result = await service.addToCommunity(dto);

      expect(templatesRepo.findOne).toHaveBeenCalledWith({ where: { id: dto.template_id } });
      expect(templatesRepo.save).toHaveBeenCalledWith(updatedTemplate);
      expect(result.success).toBe(true);
      expect(result.data).toEqual(updatedTemplate);
    });

    it('should throw NotFoundException when template not found', async () => {
      const dto = {
        template_id: 999,
        template_type: 'community',
      };

      templatesRepo.findOne.mockResolvedValue(null);

      await expect(service.addToCommunity(dto)).rejects.toThrow(
        new NotFoundException(`Template with ID ${dto.template_id} not found`),
      );
    });
  });

  describe('getListOfCommunityTemplates', () => {
    it('should return all templates', async () => {
      const mockTemplates = [mockTemplate];
      templatesRepo.find.mockResolvedValue(mockTemplates as Template[]);

      const result = await service.getListOfCommunityTemplates();

      expect(templatesRepo.find).toHaveBeenCalled();
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockTemplates);
    });

    it('should return empty array when no templates found', async () => {
      templatesRepo.find.mockResolvedValue([]);

      const result = await service.getListOfCommunityTemplates();

      expect(result.success).toBe(true);
      expect(result.data).toEqual([]);
    });
  });

  describe('addToLibrary', () => {
    it('should add template to library successfully', async () => {
      const dto = { template_id: 1 };
      const newAccess = { ...mockUserTemplateAccess, access_type: 'copy', favorite: false };

      templatesRepo.findOne.mockResolvedValue(mockTemplate as Template);
      userTemplateAccessRepo.findOne.mockResolvedValue(null);
      userTemplateAccessRepo.create.mockReturnValue(newAccess as UserTemplateAccess);
      userTemplateAccessRepo.save.mockResolvedValue(newAccess as UserTemplateAccess);

      const result = await service.addToLibrary(dto, mockUser);

      expect(templatesRepo.findOne).toHaveBeenCalledWith({ where: { id: dto.template_id } });
      expect(userTemplateAccessRepo.findOne).toHaveBeenCalledWith({
        where: { template_id: dto.template_id, user_id: mockUser.id, access_type: 'copy' },
      });
      expect(userTemplateAccessRepo.create).toHaveBeenCalledWith({
        template_id: dto.template_id,
        user_id: mockUser.id,
        access_type: 'copy',
        favorite: false,
      });
      expect(result.success).toBe(true);
      expect(result.message).toBe('Template added to library successfully');
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should return success when template already in library', async () => {
      const dto = { template_id: 1 };
      const existingAccess = { ...mockUserTemplateAccess, access_type: 'copy' };

      templatesRepo.findOne.mockResolvedValue(mockTemplate as Template);
      userTemplateAccessRepo.findOne.mockResolvedValue(existingAccess as UserTemplateAccess);

      const result = await service.addToLibrary(dto, mockUser);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Template already in your library');
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should return error when template not found', async () => {
      const dto = { template_id: 999 };

      templatesRepo.findOne.mockResolvedValue(null);

      const result = await service.addToLibrary(dto, mockUser);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Template not found');
      expect(result.status).toBe(HttpStatus.NOT_FOUND);
    });

    it('should handle save failure', async () => {
      const dto = { template_id: 1 };
      const newAccess = { ...mockUserTemplateAccess, access_type: 'copy' };

      templatesRepo.findOne.mockResolvedValue(mockTemplate as Template);
      userTemplateAccessRepo.findOne.mockResolvedValue(null);
      userTemplateAccessRepo.create.mockReturnValue(newAccess as UserTemplateAccess);
      userTemplateAccessRepo.save.mockResolvedValue(null as any);

      const result = await service.addToLibrary(dto, mockUser);

      expect(result.success).toBe(false);
      expect(result.status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    });

    it('should handle errors and rethrow them', async () => {
      const dto = { template_id: 1 };

      templatesRepo.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.addToLibrary(dto, mockUser)).rejects.toThrow('Database error');
    });
  });

  describe('addToFavourite', () => {
    it('should add template to favorites when no existing access', async () => {
      const dto = { template_id: 1 };
      const favoriteAccess = { ...mockUserTemplateAccess, favorite: true, access_type: 'favorite' };

      templatesRepo.findOne.mockResolvedValue(mockTemplate as Template);
      userTemplateAccessRepo.findOne.mockResolvedValue(null);
      userTemplateAccessRepo.create.mockReturnValue(favoriteAccess as UserTemplateAccess);
      userTemplateAccessRepo.save.mockResolvedValue(favoriteAccess as UserTemplateAccess);

      const result = await service.addToFavourite(dto, mockUser);

      expect(userTemplateAccessRepo.create).toHaveBeenCalledWith({
        template_id: dto.template_id,
        user_id: mockUser.id,
        access_type: 'favorite',
        favorite: true,
      });
      expect(result.success).toBe(true);
      expect(result.message).toBe('Template added to favorites successfully');
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should update existing access to favorite', async () => {
      const dto = { template_id: 1 };
      const existingAccess = { ...mockUserTemplateAccess, favorite: false };
      const updatedAccess = { ...existingAccess, favorite: true, access_type: 'favorite' };

      templatesRepo.findOne.mockResolvedValue(mockTemplate as Template);
      userTemplateAccessRepo.findOne.mockResolvedValue(existingAccess as UserTemplateAccess);
      userTemplateAccessRepo.save.mockResolvedValue(updatedAccess as UserTemplateAccess);

      const result = await service.addToFavourite(dto, mockUser);

      expect(existingAccess.favorite).toBe(true);
      expect(existingAccess.access_type).toBe('favorite');
      expect(result.success).toBe(true);
    });

    it('should return success when already favorited', async () => {
      const dto = { template_id: 1 };
      const existingAccess = { ...mockUserTemplateAccess, favorite: true };

      templatesRepo.findOne.mockResolvedValue(mockTemplate as Template);
      userTemplateAccessRepo.findOne.mockResolvedValue(existingAccess as UserTemplateAccess);

      const result = await service.addToFavourite(dto, mockUser);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Template already in your favorites');
      expect(result.status).toBe(HttpStatus.OK);
    });

    it('should return error when template not found', async () => {
      const dto = { template_id: 999 };

      templatesRepo.findOne.mockResolvedValue(null);

      const result = await service.addToFavourite(dto, mockUser);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Template not found');
      expect(result.status).toBe(HttpStatus.NOT_FOUND);
    });

    it('should handle save failure', async () => {
      const dto = { template_id: 1 };
      const favoriteAccess = { ...mockUserTemplateAccess, favorite: true };

      templatesRepo.findOne.mockResolvedValue(mockTemplate as Template);
      userTemplateAccessRepo.findOne.mockResolvedValue(null);
      userTemplateAccessRepo.create.mockReturnValue(favoriteAccess as UserTemplateAccess);
      userTemplateAccessRepo.save.mockResolvedValue(null as any);

      const result = await service.addToFavourite(dto, mockUser);

      expect(result.success).toBe(false);
      expect(result.status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    });

    it('should handle errors and rethrow them', async () => {
      const dto = { template_id: 1 };

      templatesRepo.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.addToFavourite(dto, mockUser)).rejects.toThrow('Database error');
    });
  });

  describe('getAllFavourites', () => {
    it('should return all favorites for user', async () => {
      const favorites = [
        { ...mockUserTemplateAccess, favorite: true, template: mockTemplate },
      ];

      userTemplateAccessRepo.find.mockResolvedValue(favorites as UserTemplateAccess[]);

      const result = await service.getAllFavourites(mockUser);

      expect(userTemplateAccessRepo.find).toHaveBeenCalledWith({
        where: {
          user_id: mockUser.id,
          favorite: true,
        },
        relations: ['template'],
      });
      expect(result.success).toBe(true);
      expect(result.count).toBe(1);
      expect(result.data).toEqual(favorites);
    });

    it('should return empty array when no favorites found', async () => {
      userTemplateAccessRepo.find.mockResolvedValue([]);

      const result = await service.getAllFavourites(mockUser);

      expect(result.success).toBe(true);
      expect(result.count).toBe(0);
      expect(result.data).toEqual([]);
    });
  });

  describe('templateVisibility', () => {
    it('should update template visibility successfully', async () => {
      const dto = {
        template_id: 1,
        is_active: false,
      };

      const updatedTemplate = { ...mockTemplate, is_active: false };
      templatesRepo.update.mockResolvedValue({ affected: 1 } as any);
      templatesRepo.findOne.mockResolvedValue(updatedTemplate as Template);

      const result = await service.templateVisibility(dto);

      expect(templatesRepo.update).toHaveBeenCalledWith(dto.template_id, { is_active: dto.is_active });
      expect(templatesRepo.findOne).toHaveBeenCalledWith({ where: { id: dto.template_id } });
      expect(result.success).toBe(true);
      expect(result.data).toEqual(updatedTemplate);
    });

    it('should set template to active', async () => {
      const dto = {
        template_id: 1,
        is_active: true,
      };

      const updatedTemplate = { ...mockTemplate, is_active: true };
      templatesRepo.update.mockResolvedValue({ affected: 1 } as any);
      templatesRepo.findOne.mockResolvedValue(updatedTemplate as Template);

      const result = await service.templateVisibility(dto);

      expect(result.data?.is_active).toBe(true);
    });
  });

  describe('previewTemplate', () => {
    it('should return template preview successfully', async () => {
      const templateId = 1;
      jest.spyOn(service, 'previewTemplateView').mockResolvedValue([mockTemplate]);

      const result = await service.previewTemplate(templateId);

      expect(result.success).toBe(true);
      expect(result.data).toEqual([mockTemplate]);
    });
  });

  describe('previewTemplateView', () => {
    it('should return template when found', async () => {
      const templateId = 1;
      templatesRepo.find.mockResolvedValue([mockTemplate] as Template[]);

      const result = await service['previewTemplateView'](templateId);

      expect(templatesRepo.find).toHaveBeenCalledWith({ where: { id: templateId } });
      expect(result).toEqual([mockTemplate]);
    });

    it('should return error message when template not found', async () => {
      const templateId = 999;
      templatesRepo.find.mockResolvedValue([]);

      const result = await service['previewTemplateView'](templateId);

      expect(result).toEqual({ message: 'No template found', status: 404 });
    });

    it('should handle errors gracefully', async () => {
      const templateId = 1;
      templatesRepo.find.mockRejectedValue(new Error('Database error'));

      const result = await service['previewTemplateView'](templateId);

      expect(result).toEqual({
        message: 'Error fetching template preview',
        error: 'Database error',
        status: 500,
      });
    });
  });

  describe('createTemplateRequest', () => {
    it('should create template request for organisation user', async () => {
      const input = {
        name: 'New Template Request',
        description: 'Description',
        filePath: null,
      };
      const opts = { roleIsDoctor: false };

      const createdTemplate = {
        ...mockTemplate,
        template_type: 'organisation',
        name: input.name,
        is_active: false,
        status: 'todo',
      };

      templatesRepo.create.mockReturnValue(createdTemplate as Template);
      templatesRepo.save.mockResolvedValue(createdTemplate as Template);
      userTemplateAccessRepo.create.mockReturnValue(mockUserTemplateAccess as UserTemplateAccess);
      userTemplateAccessRepo.save.mockResolvedValue(mockUserTemplateAccess as UserTemplateAccess);
      mailService.sendTemplateRequest.mockResolvedValue(undefined);

      const result = await service.createTemplateRequest(input, mockUser, opts);

      expect(templatesRepo.create).toHaveBeenCalledWith({
        template_type: 'organisation',
        name: input.name,
        file_name: undefined,
        is_active: false,
        status: 'todo',
      });
      expect(mailService.sendTemplateRequest).toHaveBeenCalledWith({
        email: mockUser.email,
        name: mockUser.full_name,
        filePath: null,
      });
      expect(result.success).toBe(true);
      expect(result.data).toEqual(createdTemplate);
    });

    it('should create template request for doctor user', async () => {
      const input = {
        name: 'Doctor Template Request',
        description: null,
        filePath: null,
      };
      const opts = {
        roleIsDoctor: true,
        visibilityToUserIds: [100],
        specializationIds: [10],
      };

      const createdTemplate = {
        ...mockTemplate,
        template_type: 'doctor',
        name: input.name,
        is_active: false,
        status: 'todo',
      };

      templatesRepo.create.mockReturnValue(createdTemplate as Template);
      templatesRepo.save.mockResolvedValue(createdTemplate as Template);
      userTemplateAccessRepo.create.mockReturnValue(mockUserTemplateAccess as UserTemplateAccess);
      userTemplateAccessRepo.save.mockResolvedValue(mockUserTemplateAccess as UserTemplateAccess);
      mailService.sendTemplateRequest.mockResolvedValue(undefined);

      const result = await service.createTemplateRequest(input, mockUser, opts);

      expect(templatesRepo.create).toHaveBeenCalledWith({
        template_type: 'doctor',
        name: input.name,
        file_name: undefined,
        is_active: false,
        status: 'todo',
      });
      expect(userTemplateAccessRepo.create).toHaveBeenCalledWith({
        template_id: createdTemplate.id,
        visibility_type: 'restricted',
        visibility_to: opts.visibilityToUserIds,
        organisations: undefined,
        specialities: opts.specializationIds,
      });
      expect(result.success).toBe(true);
    });

    it('should extract file name from file path', async () => {
      const input = {
        name: 'Template with File',
        description: null,
        filePath: '/path/to/file/template.pdf',
      };

      const createdTemplate = {
        ...mockTemplate,
        file_name: 'template.pdf',
      };

      templatesRepo.create.mockReturnValue(createdTemplate as Template);
      templatesRepo.save.mockResolvedValue(createdTemplate as Template);
      userTemplateAccessRepo.create.mockReturnValue(mockUserTemplateAccess as UserTemplateAccess);
      userTemplateAccessRepo.save.mockResolvedValue(mockUserTemplateAccess as UserTemplateAccess);
      mailService.sendTemplateRequest.mockResolvedValue(undefined);

      await service.createTemplateRequest(input, mockUser);

      expect(templatesRepo.create).toHaveBeenCalledWith({
        template_type: 'organisation',
        name: input.name,
        file_name: 'template.pdf',
        is_active: false,
        status: 'todo',
      });
    });

    it('should use user id as visibility_to when not provided for doctor', async () => {
      const input = {
        name: 'Doctor Template',
        description: null,
        filePath: null,
      };
      const opts = { roleIsDoctor: true };

      const createdTemplate = {
        ...mockTemplate,
        template_type: 'doctor',
      };

      templatesRepo.create.mockReturnValue(createdTemplate as Template);
      templatesRepo.save.mockResolvedValue(createdTemplate as Template);
      userTemplateAccessRepo.create.mockReturnValue(mockUserTemplateAccess as UserTemplateAccess);
      userTemplateAccessRepo.save.mockResolvedValue(mockUserTemplateAccess as UserTemplateAccess);
      mailService.sendTemplateRequest.mockResolvedValue(undefined);

      await service.createTemplateRequest(input, mockUser, opts);

      expect(userTemplateAccessRepo.create).toHaveBeenCalledWith({
        template_id: createdTemplate.id,
        visibility_type: 'restricted',
        visibility_to: [mockUser.id],
        organisations: undefined,
        specialities: undefined,
      });
    });

    it('should handle user with created_by_id for organisation', async () => {
      const input = {
        name: 'Org Template',
        description: null,
        filePath: null,
      };
      const userWithOrg = { ...mockUser, created_by_id: 5 };

      const createdTemplate = {
        ...mockTemplate,
        template_type: 'organisation',
      };

      templatesRepo.create.mockReturnValue(createdTemplate as Template);
      templatesRepo.save.mockResolvedValue(createdTemplate as Template);
      userTemplateAccessRepo.create.mockReturnValue(mockUserTemplateAccess as UserTemplateAccess);
      userTemplateAccessRepo.save.mockResolvedValue(mockUserTemplateAccess as UserTemplateAccess);
      mailService.sendTemplateRequest.mockResolvedValue(undefined);

      await service.createTemplateRequest(input, userWithOrg);

      expect(userTemplateAccessRepo.create).toHaveBeenCalledWith({
        template_id: createdTemplate.id,
        visibility_type: 'all',
        visibility_to: undefined,
        organisations: [5],
        specialities: undefined,
      });
    });

    it('should handle errors and rethrow them', async () => {
      const input = {
        name: 'Error Template',
        description: null,
        filePath: null,
      };

      templatesRepo.create.mockImplementation(() => {
        throw new Error('Database error');
      });

      await expect(service.createTemplateRequest(input, mockUser)).rejects.toThrow('Database error');
    });
  });

  describe('accessibleTemplates', () => {
    it('should return all templates for admin role', async () => {
      const mockTemplates = [mockTemplate];
      (templatesRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockTemplates);

      const result = await service.accessibleTemplates(0, 1, 1);

      expect(templatesRepo.createQueryBuilder).toHaveBeenCalledWith('template');
      expect(mockQueryBuilder.leftJoin).toHaveBeenCalled();
      expect(result).toEqual(mockTemplates);
    });

    it('should filter templates for organisation role', async () => {
      const mockTemplates = [mockTemplate];
      (templatesRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockTemplates);

      await service.accessibleTemplates(1, 1, 5);

      expect(mockQueryBuilder.where).toHaveBeenCalled();
      expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
    });

    it('should filter templates for doctor role', async () => {
      const mockTemplates = [mockTemplate];
      (templatesRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockTemplates);

      await service.accessibleTemplates(2, 1, 5, ['cardiology']);

      expect(mockQueryBuilder.where).toHaveBeenCalled();
      expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
    });

    it('should apply search filter when searchKey provided', async () => {
      const mockTemplates = [mockTemplate];
      (templatesRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockTemplates);

      await service.accessibleTemplates(0, 1, 1, [], 'test');

      expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
    });

    it('should filter requested templates when requestedTemplate is true', async () => {
      const mockTemplates = [mockTemplate];
      (templatesRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockTemplates);

      await service.accessibleTemplates(0, 1, 1, [], undefined, 'true');

      expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
    });

    it('should handle multiple doctor specialities', async () => {
      const mockTemplates = [mockTemplate];
      (templatesRepo.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (mockQueryBuilder.getMany as jest.Mock).mockResolvedValue(mockTemplates);

      await service.accessibleTemplates(2, 1, 5, ['cardiology', 'neurology']);

      expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
    });
  });

  describe('computeOrgId', () => {
    it('should return created_by_id when available', () => {
      const user = { id: 1, created_by_id: 5 };
      const result = service['computeOrgId'](user);
      expect(result).toBe(5);
    });

    it('should return user id when created_by_id is null', () => {
      const user = { id: 1, created_by_id: null };
      const result = service['computeOrgId'](user);
      expect(result).toBe(1);
    });

    it('should return user id when created_by_id is undefined', () => {
      const user = { id: 1 };
      const result = service['computeOrgId'](user);
      expect(result).toBe(1);
    });
  });
});

