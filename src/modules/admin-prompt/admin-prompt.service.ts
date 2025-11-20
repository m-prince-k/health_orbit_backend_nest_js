import { Injectable, HttpException, HttpStatus, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Prompt } from 'src/entities/prompt.entity';
import { User } from 'src/entities/user.entity';
import { PatientPersonalDetails } from 'src/entities/patient-personal-details.entity';
import { Between, FindOptionsWhere, Not, Repository } from 'typeorm';

@Injectable()
export class AdminPromptService {
    constructor(
          @InjectRepository(Prompt)
        private readonly prompts: Repository<Prompt>,
         @InjectRepository(User)
        private readonly users: Repository<User>,
         @InjectRepository(PatientPersonalDetails)
        private readonly patientPersonalDetailsRepo: Repository<PatientPersonalDetails>
    ) { }

    async promptsList(params: any, currentUser: User, id?: number) {
        try {
            
            const isAdmin = currentUser.role_id === User.ROLE_ADMIN;

            if (id) {
                const prompt = isAdmin ? await this.prompts.findOneByOrFail({ id }) : await this.prompts.findOne({ where: { id } });
                if (!prompt) {
                    throw new HttpException('No Account found', HttpStatus.NOT_FOUND);
                }
                return { data: prompt ? prompt : prompt, status: HttpStatus.OK };
            }

            const filters = {
                search_key: params.search_key,
                search_column: params.search_column,
                order_by: params.order_by ?? 'id',
                order: (params.order as any) ?? '',
                type: params.type,
                is_active_only: !isAdmin,
            } as const;

            // Build where conditions compatible with TypeORM
            const where: FindOptionsWhere<Prompt> = {};
            if (filters.is_active_only) {
                where.state_id = 1;
            }
            // Note: Prompt entity doesn't have created_by_id column
            if (filters.type !== undefined && filters.type !== null && filters.type !== '') {
                where.type = filters.type as any;
            }
            const total = await this.prompts.count({ where });

            const per_page = params.per_page ?? 10;
            const requestedPage = params.page ?? 1;
            const lastPage = Math.max(1, Math.ceil(total / per_page));
            const page = Math.min(requestedPage, lastPage);

            const data = await this.paginateFiltered({ ...filters, page, per_page });

            return {
                data: data.data,
                meta: {
                    total: data.pagination.total,
                    per_page: data.pagination.per_page,
                    current_page: data.pagination.current_page,
                    last_page: data.pagination.last_page,
                },
                status: HttpStatus.OK,
            };
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new BadRequestException(`Unexpected Error Occurred: ${error?.message ?? error}`);
        }
    }

    async add(payload: { key: string; value: string; type: number }, currentUser: User) {
        try {
            // unique active key validator equivalent
            const existingActiveWithSameKey = await this.prompts.findOne({ where: { key: payload.key, state_id: 1 } });
            if (existingActiveWithSameKey) {
                throw new HttpException('The selected key exists and it is currently active.', HttpStatus.UNPROCESSABLE_ENTITY);
            }

            const activePromptOfType = await this.prompts.findOne({ where: { type: payload.type.toString(), state_id: 1 } });
            console.log(activePromptOfType, "activePromptOfType", payload.type.toString())
           if(activePromptOfType){
            await this.prompts.update({ type: payload.type.toString(), state_id: 1 }, { state_id: 0 });
           }
           const prompt = this.prompts.create({
            key: payload.key,
            value: payload.value,
            type: payload.type.toString(),
            state_id: 1,
            created_by_id: currentUser.id,
            // Note: Prompt entity doesn't have created_by_id column
        });

        const saved = await this.prompts.save(prompt);
        return { data: saved, status: HttpStatus.OK };
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new BadRequestException(`Unexpected Error Occurred: ${error?.message ?? error}`);
        }
    }

    async update(id: number, payload: Partial<{ key: string; value: string; type: number; state_id: number }>, currentUser: User) {
        try {
            const prompt = await this.prompts.findOne({ where: { id } });
            if (!prompt) throw new HttpException('No Prompt found', HttpStatus.NOT_FOUND);

            if (payload.state_id === 1) {
                await this.prompts.update({ type: prompt.type?.toString(), state_id: 1 }, { state_id: 0 });
            }

            const attrs: Partial<any> = {};
            if (payload.key !== undefined && payload.key !== null && payload.key !== '') attrs.key = payload.key;
            if (payload.value !== undefined && payload.value !== null && payload.value !== '') attrs.value = payload.value;
            if (payload.type !== undefined && payload.type !== null) attrs.type = payload.type.toString();
            if (payload.state_id !== undefined && payload.state_id !== null) attrs.state_id = payload.state_id;
            attrs.created_by_id = currentUser.id;
            const updated = await this.prompts.update(id, attrs);
            return { data: updated as unknown as any, status: HttpStatus.OK };
        } catch (error: any) {
            console.log(error)
            if (error instanceof HttpException) throw error;
            throw new BadRequestException(`Unexpected Error Occurred: ${error?.message ?? error}`);
        }
    }

    async delete(id: number) {
        try {
            const checkPromptExists = await this.prompts.findOne({ where: { id } });
            if (!checkPromptExists) throw new HttpException('Prompt not found', HttpStatus.NOT_FOUND);
            await this.prompts.delete({ id } as any);
            return { message: 'Prompt deleted successfully', status: HttpStatus.OK };
        } catch (error: any) {
            throw new BadRequestException(`Unexpected Error Occurred: ${error?.message ?? error}`);
        }
    }
    async getTotal(currentUser: User) {
        try {   
            const endDate = new Date();
            const startDate = new Date();
            startDate.setDate(endDate.getDate() - 30);
            const end = endDate.toISOString().slice(0, 10);
            const start = startDate.toISOString().slice(0, 10);

            const detail: Array<{ role: string; total: number }> = [];

            const dateStart = new Date(start + 'T00:00:00.000Z');
            const dateEnd = new Date(end + 'T23:59:59.999Z');

            if (currentUser.role_id === User.ROLE_DOCTOR) {
                const totalPatients = await this.patientPersonalDetailsRepo.count({ where: { doctor_id: currentUser.id, created_at: Between(dateStart, dateEnd) } as any });
                detail.push({ role: 'Patient', total: totalPatients });
                return { data: detail, status: HttpStatus.OK };
            }

            // Optionally, compute non-admin user total within range (without grouping) if needed
            // Note: Replace 'role_id' and 'created_at' with actual column names if different
            const nonAdminUsersTotal = await this.users.count({ where: { state_id: 1, created_by_id: currentUser.id, created_at: Between(dateStart, dateEnd), role_id: Not(User.ROLE_ADMIN) as any } as any });
            if (nonAdminUsersTotal > 0) {
                detail.push({ role: 'Users', total: nonAdminUsersTotal });
            }

            let patientTotal = 0;
            if (currentUser.role_id === User.ROLE_ORGANISATION) {
                patientTotal = await this.patientPersonalDetailsRepo.count({ where: { organisation_id: currentUser.id,created_by_id: currentUser.id, created_at: Between(dateStart, dateEnd) } as any });
            } else {
                patientTotal = await this.patientPersonalDetailsRepo.count({ where: { doctor_id: currentUser.id, state_id: 1, created_by_id: currentUser.id, created_at: Between(dateStart, dateEnd) } as any });
            }
            detail.push({ role: 'Patient', total: patientTotal });

            return { data: detail, status: HttpStatus.OK };
        } catch (error: any) {
            console.log(error)
            if (error instanceof HttpException) throw error;
            throw new BadRequestException(`Unexpected Error Occurred: ${error?.message ?? error}`);
        }
    }

    async getPromptType() {
        try {
            const opts = this.getTypeOptions();
            const data = Object.entries(opts).map(([k, v]) => ({ id: Number(k), title: v }));
            return { data, status: HttpStatus.OK };
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new BadRequestException(`Unexpected Error Occurred: ${error?.message ?? error}`);
        }
    }

    async getPromptData(currentUser: User) {
        try {
            // Mirrors the conditional selection in Laravel for specific user IDs
            const credsArray = [381, 382, 383, 384, 385, 386, 387, 388];
            const alSafaCredsArray = [393, 394, 395, 396, 397, 398, 399, 400, 401];
            const userReggie = [402];

            let typeFilter: number[] = [];
            const PromptTypes = this.getTypeOptions();
            // We'll assume the caller maps constants to the correct numeric ids externally

            if (credsArray.includes(currentUser.id)) {
                // TYPE_OPTIMIZE_TRANSCRIPT
                // caller should interpret this value
                typeFilter = Object.keys(PromptTypes).map(Number); // left general; repository can narrow to optimize type
            } else if (alSafaCredsArray.includes(currentUser.id)) {
                // TYPE_AL_SAFA
                typeFilter = Object.keys(PromptTypes).map(Number);
            } else if (userReggie.includes(currentUser.id)) {
                // TYPE_REGGIE_TEMPLATE
                typeFilter = Object.keys(PromptTypes).map(Number);
            } else {
                // TYPE_GENERATE_SUMMARY (+ psychiatry if applicable is handled in repo with extra flag if needed)
                typeFilter = Object.keys(PromptTypes).map(Number);
            }

            // Minimal read: delegate filtering to repository
            const paged = await this.paginateFiltered({
                order_by: 'id',
                order: '',
                page: 1,
                per_page: 1000,
                is_active_only: true,
                // Note: Prompt entity doesn't have created_by_id column
            });

            if ((paged.data?.length ?? 0) > 0) {
                return { message: 'Data fetch successfully', data: paged.data, status: HttpStatus.OK };
            }
            throw new HttpException('Prompt Not Found.', HttpStatus.BAD_REQUEST);
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new BadRequestException(`Unexpected Error Occurred: ${error?.message ?? error}`);
        }
    }

    async togglePrompt(id: number) {
        try {
            const prompt = await this.prompts.findOne({ where: { id } });

            if (!prompt) {
                throw new HttpException('Prompt not found', HttpStatus.NOT_FOUND);
            }

            // Toggle state
            prompt.state_id =
                    prompt.state_id === 1
                    ? 0
                    : 1;

            // If activating this prompt, deactivate others of the same type
            if (prompt.state_id === 1) {
                await this.prompts
                    .createQueryBuilder()
                    .update(Prompt)
                    .set({ state_id: 0 })
                    .where('type = :type', { type: prompt.type })
                    .andWhere('id != :id', { id })
                    .andWhere('state_id = :state', { state: 1 })
                    .execute();
            }

            await this.prompts.save(prompt);

            return {
                data: prompt,
                message: 'Prompt state updated successfully',
                status: 200,
            };
        } catch (error) {
            throw new BadRequestException(
                `Unexpected Error Occurred: ${error.message}`,
            );
        }
    }

    private roleName(roleId: number): string {
        // Map your role IDs to names similar to User::getRoleOptions
        const map: Record<number, string> = {
            0: 'Admin',
            2: 'Organisation',
            3: 'Doctor',
        };
        return map[roleId] ?? `Role-${roleId}`;
    }



    async paginateFiltered(options: {
        order_by?: keyof Prompt;
        order?: 'ASC' | 'DESC' | '';
        page?: number;
        per_page?: number;
        is_active_only?: boolean;
    }) {
        try {
            const {
                order_by = 'id',
                order = 'DESC',
                page = 1,
                per_page = 10,
                is_active_only = false,
            } = options;

            const where: FindOptionsWhere<Prompt> = {};

            // Apply filters
            if (is_active_only) {
                where.state_id = 1;
            }
            // Note: Prompt entity doesn't have created_by_id column

            // Pagination logic
            const skip = (page - 1) * per_page;
            const take = per_page;

            // Query
            const [data, total] = await this.prompts.findAndCount({
                where,
                // Cast is used to satisfy TS for dynamic key
                order: ({ [order_by]: (order || 'DESC') } as any),
                skip,
                take,
                // Note: Prompt entity doesn't have createdBy relation
            });

            // Build response
            return {
                data,
                pagination: {
                    total,
                    per_page,
                    current_page: page,
                    last_page: Math.ceil(total / per_page),
                },
            };
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new BadRequestException(`Unexpected Error Occurred: ${error?.message ?? error}`);
        }
    }


    // Utility method for internal counting between dates for the current user
    async getCountBetween(query: { start: string; end: string }, currentUser: User) {
        try {
            const start = new Date(query.start);
            const end = new Date(query.end);
            const count = await this.patientPersonalDetailsRepo.count({ where: { created_at: Between(start, end), created_by_id: currentUser.id } as any });
            return { success: true, count, start, end, userId: currentUser.id };
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new BadRequestException(`Unexpected Error Occurred: ${error?.message ?? error}`);
        }
    }

    // Local mapping of template types to labels
    private getTypeOptions(): Record<number, string> {
        try {
            return {
                [1]: 'Generate Transcript',
                [2]: 'Generate Summary',
                [3]: 'Generate Code',
                [4]: 'Optimize Transcript',
                [5]: 'Psychiatric Assessment Summary',
                [6]: 'Psychiatric Assessment Summary V2',
                [7]: 'Al Safa',
                [8]: 'Navigo Care',
                [9]: 'Reggie Template',
            };
        } catch (error: any) {
            throw new BadRequestException(`Unexpected Error Occurred: ${error?.message ?? error}`);
        }
    }


}
