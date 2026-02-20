import { Injectable } from '@nestjs/common';
import { AbilityBuilder, createMongoAbility, MongoAbility } from '@casl/ability';
import { PrismaService } from '../prisma/prisma.service';
import { RequestUser } from '../auth/dto/request-user.dto';

export type Actions = 'create' | 'read' | 'update' | 'delete' | 'manage';
export type Subjects = 'Chat' | 'User' | 'all';

export type AppAbility = MongoAbility<[Actions, Subjects]>;

@Injectable()
export class CaslAbilityFactory {
  constructor(private prisma: PrismaService) {}

  async createForUser(user: RequestUser): Promise<AppAbility> {
    const { can, build } = new AbilityBuilder<AppAbility>(createMongoAbility);

    const userWithPermissions = await this.prisma.user.findUnique({
      where: { id: user.id },
      include: {
        rolePermission: true,
      },
    });

    if (!userWithPermissions) {
      return build();
    }

    const permissions = userWithPermissions.rolePermission.permissions;

    for (const permission of permissions) {
      const parsedPermission = this.parsePermission(permission);
      if (parsedPermission) {
        const { action, subject } = parsedPermission;
        can(action, subject);
      }
    }

    return build();
  }

  private parsePermission(permission: string): { action: Actions; subject: Subjects } | null {
    const parts = permission.split(':');
    if (parts.length !== 2) {
      return null;
    }

    const [subjectPart, actionPart] = parts;

    const subject = this.capitalizeFirst(subjectPart) as Subjects;
    const action = actionPart.toLowerCase() as Actions;

    if (!this.isValidAction(action) || !this.isValidSubject(subject)) {
      return null;
    }

    return { action, subject };
  }

  private capitalizeFirst(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  }

  private isValidAction(action: string): action is Actions {
    return ['create', 'read', 'update', 'delete', 'manage'].includes(action);
  }

  private isValidSubject(subject: string): subject is Subjects {
    return ['Chat', 'User', 'all'].includes(subject);
  }
}
