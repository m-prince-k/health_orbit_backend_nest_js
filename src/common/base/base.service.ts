import { Repository, FindOptionsWhere, FindManyOptions } from 'typeorm';
import { BaseEntity } from './base.entity';

export abstract class BaseService<T extends BaseEntity> {
  constructor(protected readonly repository: Repository<T>) { }

  async create(data: any) {
    try {
      const entity = this.repository.create(data);
      return this.repository.save(entity);
    } catch (error) {
      throw error;
    }
  }

  async findAll(options?: FindManyOptions<T>): Promise<T[]> {
    return this.repository.find(options);
  }

  async findOne(id: number): Promise<T | null> {
    return this.repository.findOne({ where: { id } as FindOptionsWhere<T> });
  }

  async findOneBy(where: FindOptionsWhere<T>): Promise<T | null> {
    return this.repository.findOne({ where });
  }

  async update(id: number, data: any): Promise<T | null> {
    await this.repository.update(id, data);
    return this.findOne(id);
  }

  async remove(id: number): Promise<{ message: string }> {
    try {
      await this.repository.softDelete(id);
      return { message: 'Record deleted successfully' };
    } catch (error: any) {
      return { message: `Unexpected Error Occurred ${error?.message ?? ''}` };
    }
  }

  async count(where?: FindOptionsWhere<T>): Promise<number> {
    return this.repository.count({ where });
  }
}
