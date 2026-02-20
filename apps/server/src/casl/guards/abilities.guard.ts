import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CaslAbilityFactory } from '../casl-ability.factory';
import { CHECK_ABILITIES_KEY, RequiredAbility } from '../decorators/check-abilities.decorator';
import { RequestUser } from '../../auth/dto/request-user.dto';

@Injectable()
export class AbilitiesGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private abilityFactory: CaslAbilityFactory
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredAbilities = this.reflector.getAllAndOverride<RequiredAbility[]>(CHECK_ABILITIES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredAbilities || requiredAbilities.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user: RequestUser = request.user;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    const ability = await this.abilityFactory.createForUser(user);

    request.ability = ability;

    for (const required of requiredAbilities) {
      const canPerformAction = ability.can(required.action, required.subject);

      if (!canPerformAction) {
        throw new ForbiddenException(`You cannot ${required.action} ${required.subject}`);
      }
    }

    return true;
  }
}
