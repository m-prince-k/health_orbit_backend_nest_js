import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { User } from '../../entities/user.entity';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    
    if (!requiredRoles) {
      return true;
    }
    
    const { user } = context.switchToHttp().getRequest();
   

    if (!user) return false;

    // Support string role(s) or numeric role_id via entity constants
    const roleMap: Record<string, number> = {
      admin: User.ROLE_ADMIN,
      organisation: User.ROLE_ORGANISATION,
      organization: User.ROLE_ORGANISATION,
      doctor: User.ROLE_DOCTOR,
      sales: User.ROLE_SALES,
    };

    return requiredRoles.some((required) => {
      const expectedId = roleMap[required];

      // If controller provided string role and request has numeric role_id
      if (typeof user.role_id === 'number' && expectedId !== undefined) {
        return user.role_id === expectedId;
      }

      // If role_id is a numeric string
      if (typeof user.role_id === 'string' && expectedId !== undefined) {
        const numericrole_id = Number(user.role_id);
        if (!Number.isNaN(numericrole_id)) {
          return numericrole_id === expectedId;
        }
      }

      // If request contains role as string or array of strings
      if (Array.isArray(user.role)) {
        return user.role.includes(required);
      }
      if (typeof user.role === 'string') {
        return user.role === required;
      }

      return false;
    });
  }
}
