import { Injectable, HttpException, HttpStatus, InternalServerErrorException } from '@nestjs/common';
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
import { Feature } from 'src/entities/feature.entity';
import { Repository } from 'typeorm';
import { FeatureAccess } from 'src/entities/feature-access.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from 'src/entities/user.entity';

export enum FeatureState {
  INACTIVE = 0,
  ACTIVE = 1,
}


@Injectable()
export class FeatureService {
  constructor(
    @InjectRepository(Feature)
    private readonly featureRepo: Repository<Feature>,
    @InjectRepository(FeatureAccess)
    private readonly featureAccessRepo: Repository<FeatureAccess>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  /**
   * Get user feature data
   */
  async getUserFeature(userId: number) {
  
    const featureData: Record<string, number> = {};

    // 1️⃣ Find all FeatureAccess rows for this user
    const userFeatures = await this.featureAccessRepo.find({where: { user_id: userId } });

    // 2️⃣ If no custom access rows exist
    if (!userFeatures || userFeatures.length === 0) {
      // Get all features (like Feature::chunk(100,...))
      const allFeatures = await this.featureRepo.find();

      for (const feature of allFeatures) {
        featureData[feature.name] = FeatureAccess.STATE_ACTIVE;
      }
    } else {
      // 3️⃣ Map existing access states
      for (const fa of userFeatures) {
        featureData[fa.feature_id] = fa.state_id;
      }
    }

    return featureData;
  }
  /**
   * Add features from routes
   */
  async addFeature(dto: CreateFeatureDto): Promise<{
    data: string;
    status: number;
  }> {
    try {
      const tag = dto.route || 'transcript';
      const routes = await this.featureRepo.query('SELECT * FROM features WHERE route = ?', [tag]);
      const filteredRoutes: Feature[] = [];


      if(!routes || routes?.length === 0) {
        return {
          data: 'No routes found',
          status: HttpStatus.BAD_REQUEST,
        };
      } else {
        for (const route of routes) {
          if (route.route === tag) {
            filteredRoutes.push(route);
            const routesName = await this.featureRepo.query('SELECT * FROM features WHERE name = ?', [route.name]);
            if (routesName?.length > 0) {
              return {
                data: `Feature ${route.name} already exists`,
                status: HttpStatus.BAD_REQUEST,
              };
            }
  
            const feature = this.featureRepo.create({
              name: route.name,
              route: route.route,
              description: dto.description,
            });
            await this.featureRepo.save(feature);
          }
        }
  
        return {
          data: 'Feature added successfully',
          status: HttpStatus.OK,
        };  
      }

    
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      console.error('Error adding feature:', error);
      throw new InternalServerErrorException('Failed to add feature');
    }
  }

  /**
   * Assign features to user
   */
  async assignFeatureToUser(userId: number, features: FeatureAccessItemDto[], createdById: number) {
    try {
      if (!userId || isNaN(userId) || userId <= 0) {
        throw new HttpException('Invalid user ID', HttpStatus.BAD_REQUEST);
      }
      if (!createdById || isNaN(createdById) || createdById <= 0) {
        throw new HttpException('Invalid created by ID', HttpStatus.BAD_REQUEST);
      }

      // Delete all existing feature access for this user
      await this.featureAccessRepo.delete({ user_id: userId });

      // Validate that all features exist before creating access records
      for (const feature of features) {
        const featureExists = await this.featureRepo.findOne({ where: { id: feature.feature_id } });
        if (!featureExists) {
          throw new HttpException(`Feature with ID ${feature.feature_id} does not exist`, HttpStatus.BAD_REQUEST);
        }
      }

      // Create new feature access records
      const featureAccessData: Partial<FeatureAccess>[] = features.map((feature) => ({
        user_id: userId,
        created_by_id: createdById,
        feature_id: feature.feature_id,
        state_id: feature.enable ? 1 : 0,
      }));

      await this.featureAccessRepo.save(featureAccessData as FeatureAccess[]);
      return {message: 'Feature assigned successfully',status: HttpStatus.OK};
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      console.error('Error assigning feature to user:', error);
      throw new InternalServerErrorException('Failed to assign feature to user');
    }
  }

  /**
   * Check feature access
   */
  async checkFeatureAccess(dto: CheckFeatureAccessDto): Promise<{
    access: boolean;
  }> {
    try {
      if (!dto.user_id || isNaN(Number(dto.user_id)) || Number(dto.user_id) <= 0) {
        throw new HttpException('Invalid user ID', HttpStatus.BAD_REQUEST);
      }
      if (!dto.feature_id || isNaN(Number(dto.feature_id))) {
        throw new HttpException('Invalid feature ID', HttpStatus.BAD_REQUEST);
      }
      const access = await this.featureAccessRepo.findOne({ where: { user_id: dto.user_id, feature_id: Number(dto.feature_id) } });
      return { access: access ? true : false };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      console.error('Error checking feature access:', error);
      throw new InternalServerErrorException('Failed to check feature access');
    }
  }

  /**
   * List features with pagination
   */
  async featureList(dto: FeatureListDto, id?: number): Promise<{
    data: Feature[] | Feature;
    meta?: {
      total: number;
      per_page: number;
      current_page: number;
      last_page: number;
    };
    status: number;
  }> {
    try {

      
      if (id) {
        const feature = await this.featureRepo.query('SELECT * FROM features WHERE id = ?', [id]);
        
        if (!feature) {
          throw new HttpException('No Feature found associated with this id.', HttpStatus.NOT_FOUND);
        }
        return {
          data: feature,
          status: HttpStatus.OK,
        };
      }

      const searchKey = dto.search_key;
      const searchColumn = dto.search_column;
      const orderBy = dto.order_by || 'id';
      const order = dto.order || 'asc';
      const page = dto.page || 1;
      const perPage = dto.per_page || 10;

      const query = this.featureRepo.createQueryBuilder('feature').where('feature.name LIKE :searchKey', { searchKey: `%${searchKey}%` });
      if (searchColumn) query.andWhere(`feature.${searchColumn} LIKE :searchKey`, { searchKey: `%${searchKey}%` });
      query.orderBy(`feature.${orderBy}`, order as 'ASC' | 'DESC');
      query.skip((page - 1) * perPage).take(perPage);

      const [features, total] = await query.getManyAndCount();

      return {
        data: features,
        meta: {
          total: total,
          per_page: perPage,
          current_page: page,
          last_page: Math.ceil(total / perPage),
        },
        status: HttpStatus.OK,
      };
    } catch (e: any) {
      if (e instanceof HttpException) {
        throw e;
      }
      throw new HttpException(`Unexpected Error Occurred: ${e?.message || 'Unknown error'}`, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Toggle feature access
   */
  async toggleFeatureAccess(dto: ToggleFeatureAccessDto): Promise<{
    message: string;
    status: number;
  }> {
    try {
      if (!dto.user_id || isNaN(Number(dto.user_id)) || Number(dto.user_id) <= 0) {
        throw new HttpException('Invalid user ID', HttpStatus.BAD_REQUEST);
      }
      if (!dto.feature_id || isNaN(Number(dto.feature_id)) || Number(dto.feature_id) <= 0) {
        throw new HttpException('Invalid feature ID', HttpStatus.BAD_REQUEST);
      }

      // Validate that the feature exists
      const featureExists = await this.featureRepo.findOne({ where: { id: dto.feature_id } });
      if (!featureExists) {
        throw new HttpException(`Feature with ID ${dto.feature_id} does not exist`, HttpStatus.BAD_REQUEST);
      }

      const access = await this.featureAccessRepo.findOne({ where: { user_id: dto.user_id, feature_id: dto.feature_id } });

      if (access) {
        await this.featureAccessRepo.update(access.id, {
          state_id: dto.state_id ? 1 : 0,
        } as FeatureAccess);
      } else {
        const newAccessEntity = this.featureAccessRepo.create({
          user_id: dto.user_id,
          feature_id: dto.feature_id,
          state_id: dto.state_id ? 1 : 0,
        } as FeatureAccess);
        await this.featureAccessRepo.save(newAccessEntity);
      }

      return {
        message: 'Access updated successfully',
        status: HttpStatus.OK,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      console.error('Error toggling feature access:', error);
      throw new InternalServerErrorException('Failed to toggle feature access');
    }
  }

  /**
   * Feature access (complex logic from original)
   */
  async featureAccess(dto: FeatureAccessDto): Promise<{
    message: string;
    status: number;
  }> {
    try {
      // This method has complex logic from the original PHP code
      // The original code has some unclear logic, so we'll implement a simplified version
      // that matches the expected behavior

      if (dto.user_id && dto.feature_id !== undefined) {
        if (isNaN(Number(dto.user_id)) || Number(dto.user_id) <= 0) {
          throw new HttpException('Invalid user ID', HttpStatus.BAD_REQUEST);
        }
        if (isNaN(Number(dto.feature_id)) || Number(dto.feature_id) <= 0) {
          throw new HttpException('Invalid feature ID', HttpStatus.BAD_REQUEST);
        }

        // Validate that the feature exists
        const featureExists = await this.featureRepo.findOne({ where: { id: dto.feature_id } });
        if (!featureExists) {
          throw new HttpException(`Feature with ID ${dto.feature_id} does not exist`, HttpStatus.BAD_REQUEST);
        }

        const access = await this.featureAccessRepo.findOne({ where: { user_id: dto.user_id, feature_id: dto.feature_id } });

        if (access) {
          if (dto.state_id !== undefined) {
            await this.featureAccessRepo.update(access.id, {
              state_id: dto.state_id ? 1 : 0,
            } as FeatureAccess);
          }
        } else {
          const newAccessEntity = this.featureAccessRepo.create({
            user_id: dto.user_id,
            feature_id: dto.feature_id,
            state_id: dto.state_id ? 1 : 0,
          } as FeatureAccess);
          await this.featureAccessRepo.save(newAccessEntity);
        }
      }

      return {
        message: 'Access updated successfully',
        status: HttpStatus.OK,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      console.error('Error updating feature access:', error);
      throw new InternalServerErrorException('Failed to update feature access');
    }
  }

  /**
   * Update feature
   */
  async updateFeature(id: number, dto: UpdateFeatureDto) {

    try {
      if (!id || isNaN(id) || id <= 0) {
        throw new HttpException('Invalid feature ID', HttpStatus.BAD_REQUEST);
      }

      let featureData = await this.featureRepo.findOne({ where: { id:id as unknown as number } });  

  
       console.log(featureData,"------------------------------>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>");
      if (!featureData) {
        throw new HttpException('No Feature found associated with this id.', HttpStatus.NOT_FOUND);
      }

      const updateData: Partial<Feature> = {};
      if (dto.name !== undefined) updateData.name = dto.name;
      if (dto.route !== undefined) updateData.route = dto.route;
      if (dto.description !== undefined) updateData.description = dto.description;

      Object.assign(featureData as Feature, updateData);
      const updated = await this.featureRepo.save(featureData as unknown as Feature[]);
      return {
        data: updated as unknown as Feature,
        message: 'Feature updated successfully',
        status: HttpStatus.OK,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      console.error('Error updating feature:', error);
      throw new InternalServerErrorException('Failed to update feature');
    }
  }

  /**
   * Add new feature
   */
  async add(dto: CreateFeatureDto, createdById?: number): Promise<{
    data: Feature;
    message: string;
    status: number;
  }> {
    try {
      if (!dto.name || dto.name.trim() === '') {
        throw new HttpException('Feature name is required', HttpStatus.BAD_REQUEST);
      }

      if (createdById && (isNaN(createdById) || createdById <= 0)) {
        throw new HttpException('Invalid created by ID', HttpStatus.BAD_REQUEST);
      }

      const feature = this.featureRepo.create({
        name: dto.name,
        route: dto.route,
        description: dto.description,
        created_by_id: createdById,
        state_id: 1,
      });

      const saved = await this.featureRepo.save(feature);

      return {
        data: saved,
        message: 'Feature added successfully',
        status: HttpStatus.OK,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      console.error('Error adding feature:', error);
      throw new InternalServerErrorException('Failed to add feature');
    }
  }
}

