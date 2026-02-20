import { SetMetadata } from '@nestjs/common';
import { Actions, Subjects } from '../casl-ability.factory';

export const CHECK_ABILITIES_KEY = 'check_abilities';

export interface RequiredAbility {
  action: Actions;
  subject: Subjects;
}

export const CheckAbilities = (...abilities: RequiredAbility[]) => SetMetadata(CHECK_ABILITIES_KEY, abilities);
