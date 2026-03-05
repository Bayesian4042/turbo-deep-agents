import { Injectable } from '@nestjs/common';
import type { BackendProtocol, EditResult, FileData, FileInfo, GrepMatch, WriteResult, DeepAgentState } from '../types';
import {
  createFileData,
  fileDataToString,
  formatReadResponse,
  globSearchFiles,
  grepMatchesFromFiles,
  performStringReplacement,
  updateFileData,
} from './utils';
import { FILE_NOT_FOUND, FILE_ALREADY_EXISTS } from '../constants/errors';

export class StateBackend implements BackendProtocol {
  constructor(private state: DeepAgentState) {}

  private getFiles(): Record<string, FileData> {
    return this.state.files || {};
  }

  lsInfo(path: string): FileInfo[] {
    const files = this.getFiles();
    const infos: FileInfo[] = [];
    const subdirs = new Set<string>();
    const normalizedPath = path.endsWith('/') ? path : `${path}/`;

    for (const [k, fd] of Object.entries(files)) {
      if (!k.startsWith(normalizedPath)) continue;
      const relative = k.substring(normalizedPath.length);
      if (relative.includes('/')) {
        subdirs.add(`${normalizedPath}${relative.split('/')[0]}/`);
        continue;
      }
      infos.push({ path: k, is_dir: false, size: fd.content.join('\n').length, modified_at: fd.modified_at });
    }

    for (const subdir of Array.from(subdirs).sort()) {
      infos.push({ path: subdir, is_dir: true, size: 0, modified_at: '' });
    }

    return infos.sort((a, b) => a.path.localeCompare(b.path));
  }

  read(filePath: string, offset = 0, limit = 2000): string {
    const fileData = this.getFiles()[filePath];
    if (!fileData) return FILE_NOT_FOUND(filePath);
    return formatReadResponse(fileData, offset, limit);
  }

  readRaw(filePath: string): FileData {
    const fileData = this.getFiles()[filePath];
    if (!fileData) throw new Error(`File '${filePath}' not found`);
    return fileData;
  }

  write(filePath: string, content: string): WriteResult {
    if (!filePath?.trim()) return { success: false, error: 'File path cannot be empty' };
    if (filePath in this.getFiles()) return { success: false, error: FILE_ALREADY_EXISTS(filePath) };
    this.state.files[filePath] = createFileData(content);
    return { success: true, path: filePath };
  }

  edit(filePath: string, oldString: string, newString: string, replaceAll = false): EditResult {
    const fileData = this.getFiles()[filePath];
    if (!fileData) return { success: false, error: FILE_NOT_FOUND(filePath) };

    const result = performStringReplacement(fileDataToString(fileData), oldString, newString, replaceAll);
    if (typeof result === 'string') return { success: false, error: result };

    const [newContent, occurrences] = result;
    this.state.files[filePath] = updateFileData(fileData, newContent);
    return { success: true, path: filePath, occurrences };
  }

  grepRaw(pattern: string, path = '/', glob: string | null = null): GrepMatch[] | string {
    return grepMatchesFromFiles(this.getFiles(), pattern, path, glob);
  }

  globInfo(pattern: string, path = '/'): FileInfo[] {
    const files = this.getFiles();
    const result = globSearchFiles(files, pattern, path);
    if (result === 'No files found') return [];
    return result.split('\n').map((p) => {
      const fd = files[p];
      return { path: p, is_dir: false, size: fd ? fd.content.join('\n').length : 0, modified_at: fd?.modified_at };
    });
  }
}

@Injectable()
export class StateService {
  createBackend(state: DeepAgentState): StateBackend {
    return new StateBackend(state);
  }
}
