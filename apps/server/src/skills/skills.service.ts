import { Injectable } from '@nestjs/common';

export interface SkillMetadata {
  name: string;
  description: string;
  path: string;
}

interface ListSkillsOptions {
  agentId?: string;
  projectSkillsDir?: string;
}

/** List available skills from the skills directory or by agentId. */
export async function listSkills(_options: ListSkillsOptions): Promise<SkillMetadata[]> {
  // TODO: implement skill discovery
  await new Promise((resolve) => setTimeout(resolve, 1000));
  return [];
}

@Injectable()
export class SkillsService {
  list(options: ListSkillsOptions): Promise<SkillMetadata[]> {
    return listSkills(options);
  }
}
