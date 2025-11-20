import { Injectable, HttpException, HttpStatus, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Specialization } from 'src/entities/specialization.entity';
import { Brackets, Repository } from 'typeorm';


export enum SpecializationState {
  INACTIVE = 0,
  ACTIVE = 1,
  DELETED = 2,
}

export interface CurrentUserLike {
  isAdmin?: () => boolean;
}


@Injectable()
export class SpecializationService {
  constructor(
    @InjectRepository(Specialization)
    private readonly repo: Repository<Specialization>,
  ) {}

  async add(payload: { name: string }) {
    try {
      if (!payload.name || typeof payload.name !== 'string') {
        throw new HttpException('The name field is required', HttpStatus.UNPROCESSABLE_ENTITY);
      }

      // uniqueness should be handled at repository/db layer with constraint or separate check
      const entity = this.repo.create({ name: payload.name });
      const saved = await this.repo.save(entity);
      return {
        data: saved,
        message: 'Specialization Added Successfully',
        status: HttpStatus.OK,
      };
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new BadRequestException(`Unexpected Error Occurred: ${error?.message ?? error}`);
    }
  }

  async update(id: number, payload: { name: string; state_id?: number; type_id?: number }) {
    try {
      if (!payload.name || typeof payload.name !== 'string') {
        throw new HttpException('The name field is required', HttpStatus.UNPROCESSABLE_ENTITY);
      }

      const spec = await this.repo.findOne({ where: { id } });
      if (!spec) throw new HttpException('No Specialization found', HttpStatus.NOT_FOUND);

      await this.repo.update(id, { name: payload.name, state_id: payload.state_id, type_id: payload.type_id });
      const updated = await this.repo.findOne({ where: { id } });
      return {
        data: updated,
        message: 'Specialization Updated Successfully',
        status: HttpStatus.OK,
      };
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new BadRequestException(`Unexpected Error Occurred: ${error?.message ?? error}`);
    }
  }

  async getSpecializations(
    params: { search_key?: string; search_column?: string; order_by?: string; order?: 'asc' | 'desc' | ''; per_page?: number; page?: number },
    currentUser: CurrentUserLike,
    id?: number,
  ) {
    try {
      const isAdmin = typeof currentUser.isAdmin === 'function' ? !!currentUser.isAdmin() : false;

      if (id) {
        const spec = await this.repo.findOne({ where: { id } });
        if (!spec) throw new HttpException('No Specialization found', HttpStatus.NOT_FOUND);
        return { message: 'Success', data: spec, status: HttpStatus.OK };
      }

      const order_by = params.order_by ?? 'id';
      const order = params.order ?? 'desc';
      const per_page = params.per_page ?? 9999;
      const requestedPage = params.page ?? 1;

      // Build query with filters
      let qb = this.repo.createQueryBuilder('s');
      if (!isAdmin) {
        qb = qb.andWhere('s.state_id = :active', { active: SpecializationState.ACTIVE });
      }
      if (params.search_key && params.search_key.trim() !== '') {
        const search = `%${params.search_key}%`;
        if (params.search_column && ['name'].includes(params.search_column)) {
          qb = qb.andWhere(`s.${params.search_column} LIKE :search`, { search });
        } else {
          qb = qb.andWhere(new Brackets((q) => {
            q.where('s.name LIKE :search', { search });
          }));
        }
      }

      const total = await qb.getCount();
      const last = Math.max(1, Math.ceil(total / per_page));
      const page = Math.min(requestedPage, last);

      // ordering
      const dir = (order?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC') as 'ASC' | 'DESC';
      const orderCol = ['id', 'name', 'state_id', 'type_id'].includes(order_by) ? order_by : 'id';
      qb = qb.orderBy(`s.${orderCol}`, dir).skip((page - 1) * per_page).take(per_page);

      const items = await qb.getMany();

      return {
        data: items,
        meta: {
          total,
          per_page,
          current_page: page,
          last_page: last,
        },
        status: HttpStatus.OK,
      };
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new BadRequestException(`Unexpected Error Occurred: ${error?.message ?? error}`);
    }
  }

  async destroy(id: number) {
    try {
      const spec = await this.repo.findOne({ where: { id } });
      if (!spec) throw new HttpException('No Record Found.', HttpStatus.NOT_FOUND);

      await this.repo.update(id, { state_id: SpecializationState.DELETED });
      return { message: 'Specialization deleted successfully', status: HttpStatus.OK };
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new BadRequestException(`Unexpected Error Occurred: ${error?.message ?? error}`);
    }
  }

  async toggleSpecialization(id: number) {
    try {
      const spec = await this.repo.findOne({ where: { id } });
      if (!spec) throw new HttpException('Toggle not found', HttpStatus.NOT_FOUND);

      const next = spec.state_id === SpecializationState.ACTIVE ? SpecializationState.INACTIVE : SpecializationState.ACTIVE;
      await this.repo.update(id, { state_id: next });
      const updated = await this.repo.findOne({ where: { id } });

      return {
        data: updated,
        message: 'Specialization state updated successfully',
        status: HttpStatus.OK,
      };
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new BadRequestException(`Unexpected Error Occurred: ${error?.message ?? error}`);
    }
  }


}
