import { Injectable } from '@nestjs/common';
import * as fs from 'fs/promises';
import * as fsSync from 'fs';
import * as path from 'path';
import { spawn } from 'child_process';
import fg from 'fast-glob';
import micromatch from 'micromatch';
import type { BackendProtocol, EditResult, FileData, FileInfo, GrepMatch, WriteResult } from '../types';
import { checkEmptyContent, formatContentWithLineNumbers, performStringReplacement } from './utils';
import { FILE_NOT_FOUND, FILE_ALREADY_EXISTS } from '../constants/errors';
import { MAX_FILE_SIZE_MB, DEFAULT_READ_LIMIT } from '../constants/limits';

const SUPPORTS_NOFOLLOW = fsSync.constants.O_NOFOLLOW !== undefined;

@Injectable()
export class FilesystemService {
  private cwd: string;
  private virtualMode: boolean;
  private maxFileSizeBytes: number;

  constructor(options: { rootDir?: string; virtualMode?: boolean; maxFileSizeMb?: number } = {}) {
    const { rootDir, virtualMode = false, maxFileSizeMb = MAX_FILE_SIZE_MB } = options;
    this.cwd = rootDir ? path.resolve(rootDir) : process.cwd();
    this.virtualMode = virtualMode;
    this.maxFileSizeBytes = maxFileSizeMb * 1024 * 1024;
  }

  private resolvePath(key: string): string {
    if (this.virtualMode) {
      const vpath = key.startsWith('/') ? key : '/' + key;
      if (vpath.includes('..') || vpath.startsWith('~')) throw new Error('Path traversal not allowed');
      const full = path.resolve(this.cwd, vpath.substring(1));
      const relative = path.relative(this.cwd, full);
      if (relative.startsWith('..') || path.isAbsolute(relative))
        throw new Error(`Path: ${full} outside root directory: ${this.cwd}`);
      return full;
    }
    return path.isAbsolute(key) ? key : path.resolve(this.cwd, key);
  }

  private toVirtPath(fullPath: string): string {
    if (!this.virtualMode) return fullPath;
    const cwdStr = this.cwd.endsWith(path.sep) ? this.cwd : this.cwd + path.sep;
    const rel = fullPath.startsWith(cwdStr)
      ? fullPath.substring(cwdStr.length)
      : fullPath.startsWith(this.cwd)
        ? fullPath.substring(this.cwd.length).replace(/^[/\\]/, '')
        : fullPath;
    return '/' + rel.split(path.sep).join('/');
  }

  async lsInfo(dirPath: string): Promise<FileInfo[]> {
    try {
      const resolved = this.resolvePath(dirPath);
      if (!(await fs.stat(resolved)).isDirectory()) return [];
      const entries = await fs.readdir(resolved, { withFileTypes: true });
      const results: FileInfo[] = [];
      for (const entry of entries) {
        const full = path.join(resolved, entry.name);
        try {
          const stat = await fs.stat(full);
          if (stat.isFile()) {
            results.push({
              path: this.virtualMode ? this.toVirtPath(full) : full,
              is_dir: false,
              size: stat.size,
              modified_at: stat.mtime.toISOString(),
            });
          } else if (stat.isDirectory()) {
            const virtPath = this.virtualMode ? this.toVirtPath(full) : full;
            results.push({
              path: virtPath.endsWith('/') ? virtPath : virtPath + '/',
              is_dir: true,
              size: 0,
              modified_at: stat.mtime.toISOString(),
            });
          }
        } catch {
          continue;
        }
      }
      return results.sort((a, b) => a.path.localeCompare(b.path));
    } catch {
      return [];
    }
  }

  async read(filePath: string, offset = 0, limit = DEFAULT_READ_LIMIT): Promise<string> {
    try {
      const resolved = this.resolvePath(filePath);
      let content: string;

      if (SUPPORTS_NOFOLLOW) {
        if (!(await fs.stat(resolved)).isFile()) return FILE_NOT_FOUND(filePath);
        const fd = await fs.open(resolved, fsSync.constants.O_RDONLY | fsSync.constants.O_NOFOLLOW);
        try {
          content = await fd.readFile({ encoding: 'utf-8' });
        } finally {
          await fd.close();
        }
      } else {
        const stat = await fs.lstat(resolved);
        if (stat.isSymbolicLink()) return `Error: Symlinks are not allowed: ${filePath}`;
        if (!stat.isFile()) return FILE_NOT_FOUND(filePath);
        content = await fs.readFile(resolved, 'utf-8');
      }

      const emptyMsg = checkEmptyContent(content);
      if (emptyMsg) return emptyMsg;

      const lines = content.split('\n');
      if (offset >= lines.length) return `Error: Line offset ${offset} exceeds file length (${lines.length} lines)`;
      return formatContentWithLineNumbers(lines.slice(offset, offset + limit), offset + 1);
    } catch (e) {
      return `Error reading file '${filePath}': ${(e as Error).message}`;
    }
  }

  async readRaw(filePath: string): Promise<FileData> {
    const resolved = this.resolvePath(filePath);
    let content: string;
    let stat: fsSync.Stats;

    if (SUPPORTS_NOFOLLOW) {
      stat = await fs.stat(resolved);
      if (!stat.isFile()) throw new Error(`File '${filePath}' not found`);
      const fd = await fs.open(resolved, fsSync.constants.O_RDONLY | fsSync.constants.O_NOFOLLOW);
      try {
        content = await fd.readFile({ encoding: 'utf-8' });
      } finally {
        await fd.close();
      }
    } else {
      stat = await fs.lstat(resolved);
      if (stat.isSymbolicLink()) throw new Error(`Symlinks are not allowed: ${filePath}`);
      if (!stat.isFile()) throw new Error(`File '${filePath}' not found`);
      content = await fs.readFile(resolved, 'utf-8');
    }

    return {
      content: content.split('\n'),
      created_at: stat.ctime.toISOString(),
      modified_at: stat.mtime.toISOString(),
    };
  }

  async write(filePath: string, content: string): Promise<WriteResult> {
    try {
      const resolved = this.resolvePath(filePath);
      try {
        const stat = await fs.lstat(resolved);
        if (stat.isSymbolicLink())
          return { success: false, error: `Cannot write to ${filePath} because it is a symlink.` };
        return { success: false, error: FILE_ALREADY_EXISTS(filePath) };
      } catch {
        /* file doesn't exist — proceed */
      }

      await fs.mkdir(path.dirname(resolved), { recursive: true });

      if (SUPPORTS_NOFOLLOW) {
        const flags =
          fsSync.constants.O_WRONLY | fsSync.constants.O_CREAT | fsSync.constants.O_TRUNC | fsSync.constants.O_NOFOLLOW;
        const fd = await fs.open(resolved, flags, 0o644);
        try {
          await fd.writeFile(content, 'utf-8');
        } finally {
          await fd.close();
        }
      } else {
        await fs.writeFile(resolved, content, 'utf-8');
      }

      return { success: true, path: filePath };
    } catch (e) {
      return { success: false, error: `Error writing file '${filePath}': ${(e as Error).message}` };
    }
  }

  async edit(filePath: string, oldString: string, newString: string, replaceAll = false): Promise<EditResult> {
    try {
      const resolved = this.resolvePath(filePath);
      let content: string;

      if (SUPPORTS_NOFOLLOW) {
        if (!(await fs.stat(resolved)).isFile()) return { success: false, error: FILE_NOT_FOUND(filePath) };
        const fd = await fs.open(resolved, fsSync.constants.O_RDONLY | fsSync.constants.O_NOFOLLOW);
        try {
          content = await fd.readFile({ encoding: 'utf-8' });
        } finally {
          await fd.close();
        }
      } else {
        const stat = await fs.lstat(resolved);
        if (stat.isSymbolicLink()) return { success: false, error: `Error: Symlinks are not allowed: ${filePath}` };
        if (!stat.isFile()) return { success: false, error: FILE_NOT_FOUND(filePath) };
        content = await fs.readFile(resolved, 'utf-8');
      }

      const result = performStringReplacement(content, oldString, newString, replaceAll);
      if (typeof result === 'string') return { success: false, error: result };
      const [newContent, occurrences] = result;

      if (SUPPORTS_NOFOLLOW) {
        const flags = fsSync.constants.O_WRONLY | fsSync.constants.O_TRUNC | fsSync.constants.O_NOFOLLOW;
        const fd = await fs.open(resolved, flags);
        try {
          await fd.writeFile(newContent, 'utf-8');
        } finally {
          await fd.close();
        }
      } else {
        await fs.writeFile(resolved, newContent, 'utf-8');
      }

      return { success: true, path: filePath, occurrences };
    } catch (e) {
      return { success: false, error: `Error editing file '${filePath}': ${(e as Error).message}` };
    }
  }

  async grepRaw(pattern: string, dirPath = '/', glob: string | null = null): Promise<GrepMatch[] | string> {
    try {
      new RegExp(pattern);
    } catch (e) {
      return `Invalid regex pattern: ${(e as Error).message}`;
    }

    let baseFull: string;
    try {
      baseFull = this.resolvePath(dirPath || '.');
    } catch {
      return [];
    }
    try {
      await fs.stat(baseFull);
    } catch {
      return [];
    }

    const results =
      (await this.ripgrepSearch(pattern, baseFull, glob)) ?? (await this.regexSearch(pattern, baseFull, glob));
    return Object.entries(results).flatMap(([fpath, items]) =>
      items.map(([line, text]) => ({ path: fpath, line, text }))
    );
  }

  private async ripgrepSearch(
    pattern: string,
    baseFull: string,
    glob: string | null
  ): Promise<Record<string, Array<[number, string]>> | null> {
    return new Promise((resolve) => {
      const args = ['--json', ...(glob ? ['--glob', glob] : []), '--', pattern, baseFull];
      const proc = spawn('rg', args, { timeout: 30000 });
      let output = '';
      proc.stdout.on('data', (d) => {
        output += d.toString();
      });
      proc.on('close', (code) => {
        if (code !== 0 && code !== 1) {
          resolve(null);
          return;
        }
        const results: Record<string, Array<[number, string]>> = {};
        for (const line of output.split('\n')) {
          if (!line.trim()) continue;
          try {
            const data = JSON.parse(line);
            if (data.type !== 'match') continue;
            const ftext = data.data?.path?.text;
            if (!ftext) continue;
            let virtPath: string;
            if (this.virtualMode) {
              const rel = path.relative(this.cwd, path.resolve(ftext));
              if (rel.startsWith('..')) continue;
              virtPath = '/' + rel.split(path.sep).join('/');
            } else {
              virtPath = ftext;
            }
            const ln: number = data.data.line_number;
            const lt: string = (data.data.lines?.text ?? '').replace(/\n$/, '');
            if (ln === undefined) continue;
            (results[virtPath] ??= []).push([ln, lt]);
          } catch {
            continue;
          }
        }
        resolve(results);
      });
      proc.on('error', () => resolve(null));
    });
  }

  private async regexSearch(
    pattern: string,
    baseFull: string,
    glob: string | null
  ): Promise<Record<string, Array<[number, string]>>> {
    let regex: RegExp;
    try {
      regex = new RegExp(pattern);
    } catch {
      return {};
    }

    const stat = await fs.stat(baseFull);
    const root = stat.isDirectory() ? baseFull : path.dirname(baseFull);
    const files = await fg('**/*', { cwd: root, absolute: true, onlyFiles: true, dot: true });
    const results: Record<string, Array<[number, string]>> = {};

    for (const fp of files) {
      try {
        if (glob && !micromatch.isMatch(path.basename(fp), glob)) continue;
        if ((await fs.stat(fp)).size > this.maxFileSizeBytes) continue;
        const lines = (await fs.readFile(fp, 'utf-8')).split('\n');
        let virtPath: string;
        if (this.virtualMode) {
          const rel = path.relative(this.cwd, fp);
          if (rel.startsWith('..')) continue;
          virtPath = '/' + rel.split(path.sep).join('/');
        } else {
          virtPath = fp;
        }
        lines.forEach((line, i) => {
          if (line && regex.test(line)) (results[virtPath] ??= []).push([i + 1, line]);
        });
      } catch {
        continue;
      }
    }
    return results;
  }

  async globInfo(pattern: string, searchPath = '/'): Promise<FileInfo[]> {
    if (pattern.startsWith('/')) pattern = pattern.substring(1);
    const resolvedSearch = searchPath === '/' ? this.cwd : this.resolvePath(searchPath);
    try {
      if (!(await fs.stat(resolvedSearch)).isDirectory()) return [];
    } catch {
      return [];
    }

    const results: FileInfo[] = [];
    try {
      const matches = await fg(pattern, { cwd: resolvedSearch, absolute: true, onlyFiles: true, dot: true });
      for (const matchedPath of matches) {
        try {
          const stat = await fs.stat(matchedPath);
          if (!stat.isFile()) continue;
          const normalized = matchedPath.split('/').join(path.sep);
          results.push({
            path: this.virtualMode ? this.toVirtPath(normalized) : normalized,
            is_dir: false,
            size: stat.size,
            modified_at: stat.mtime.toISOString(),
          });
        } catch {
          continue;
        }
      }
    } catch {
      /* ignore glob errors */
    }

    return results.sort((a, b) => a.path.localeCompare(b.path));
  }
}
