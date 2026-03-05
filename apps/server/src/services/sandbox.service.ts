import { Injectable } from '@nestjs/common';
import type {
  EditResult,
  ExecuteResponse,
  FileData,
  FileInfo,
  FileDownloadResponse,
  FileOperationError,
  FileUploadResponse,
  GrepMatch,
  SandboxBackendProtocol,
  WriteResult,
} from '../types';
import { FILE_NOT_FOUND, SYSTEM_REMINDER_FILE_EMPTY, STRING_NOT_FOUND } from '../constants/errors';
import { DEFAULT_READ_LIMIT } from '../constants/limits';

function mapErrorToOperationError(errorMessage: string, _path: string): FileOperationError {
  const e = errorMessage.toLowerCase();
  if (e.includes('no such file') || e.includes('not found') || e.includes('cannot find')) return 'file_not_found';
  if (e.includes('permission denied') || e.includes('access denied') || e.includes('read-only'))
    return 'permission_denied';
  if (e.includes('is a directory') || e.includes('directory not empty')) return 'is_directory';
  return 'invalid_path';
}

function toBase64(str: string): string {
  return Buffer.from(str, 'utf-8').toString('base64');
}

function buildNodeScript(script: string, args: Record<string, string>): string {
  let result = script;
  for (const [key, value] of Object.entries(args)) {
    result = result.replace(new RegExp(`__${key}__`, 'g'), value);
  }
  return `node -e '${result}'`;
}

/**
 * Abstract base class for sandbox backends.
 * Subclasses only need to implement execute() and id.
 */
export abstract class BaseSandbox implements SandboxBackendProtocol {
  abstract execute(command: string): Promise<ExecuteResponse>;
  abstract readonly id: string;

  async uploadFiles(files: Array<[string, Uint8Array]>): Promise<FileUploadResponse[]> {
    const responses: FileUploadResponse[] = [];
    for (const [path, content] of files) {
      try {
        const base64Content = Buffer.from(content).toString('base64');
        const escapedPath = path.replace(/'/g, "'\\''");
        const result = await this.execute(`echo '${base64Content}' | base64 -d > '${escapedPath}'`);
        responses.push({ path, error: result.exitCode !== 0 ? mapErrorToOperationError(result.output, path) : null });
      } catch {
        responses.push({ path, error: 'permission_denied' });
      }
    }
    return responses;
  }

  async downloadFiles(paths: string[]): Promise<FileDownloadResponse[]> {
    const responses: FileDownloadResponse[] = [];
    for (const path of paths) {
      try {
        const escapedPath = path.replace(/'/g, "'\\''");
        const result = await this.execute(`base64 '${escapedPath}'`);
        if (result.exitCode !== 0) {
          responses.push({ path, content: null, error: mapErrorToOperationError(result.output, path) });
        } else {
          responses.push({ path, content: Buffer.from(result.output.trim(), 'base64'), error: null });
        }
      } catch {
        responses.push({ path, content: null, error: 'permission_denied' });
      }
    }
    return responses;
  }

  async lsInfo(path: string): Promise<FileInfo[]> {
    const script = `
const fs = require("fs"), path = require("path");
const dirPath = Buffer.from("__PATH__", "base64").toString("utf-8");
try {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    try {
      const stat = fs.statSync(fullPath);
      console.log(JSON.stringify({ path: entry.name, is_dir: entry.isDirectory(), size: stat.size, modified_at: stat.mtime.toISOString() }));
    } catch (e) {}
  }
} catch (e) {}`;
    const result = await this.execute(buildNodeScript(script, { PATH: toBase64(path) }));
    return result.output
      .trim()
      .split('\n')
      .filter(Boolean)
      .reduce<FileInfo[]>((acc, line) => {
        try {
          acc.push(JSON.parse(line));
        } catch {
          /* skip */
        }
        return acc;
      }, []);
  }

  async read(filePath: string, offset = 0, limit = DEFAULT_READ_LIMIT): Promise<string> {
    const script = `
const fs = require("fs");
const filePath = Buffer.from("__PATH__", "base64").toString("utf-8");
const offset = __OFFSET__; const limit = __LIMIT__;
if (!fs.existsSync(filePath)) { console.error("Error: File not found"); process.exit(1); }
const stat = fs.statSync(filePath);
if (stat.size === 0) { console.log("${SYSTEM_REMINDER_FILE_EMPTY}"); process.exit(0); }
const lines = fs.readFileSync(filePath, "utf-8").split("\\n").slice(offset, offset + limit);
for (let i = 0; i < lines.length; i++) {
  const num = (offset + i + 1).toString().padStart(6, " ");
  console.log(num + "\\t" + lines[i]);
}`;
    const result = await this.execute(
      buildNodeScript(script, { PATH: toBase64(filePath), OFFSET: String(offset), LIMIT: String(limit) })
    );
    if (result.exitCode !== 0)
      return result.output.includes('File not found') ? FILE_NOT_FOUND(filePath) : result.output.trim();
    return result.output.trimEnd();
  }

  async readRaw(filePath: string): Promise<FileData> {
    const script = `
const fs = require("fs");
const filePath = Buffer.from("__PATH__", "base64").toString("utf-8");
if (!fs.existsSync(filePath)) { console.error("Error: File not found"); process.exit(1); }
const stat = fs.statSync(filePath);
console.log(JSON.stringify({ content: fs.readFileSync(filePath, "utf-8").split("\\n"), created_at: stat.birthtime.toISOString(), modified_at: stat.mtime.toISOString() }));`;
    const result = await this.execute(buildNodeScript(script, { PATH: toBase64(filePath) }));
    if (result.exitCode !== 0) throw new Error(`File '${filePath}' not found`);
    try {
      return JSON.parse(result.output.trim());
    } catch {
      throw new Error(`Failed to parse file data for '${filePath}'`);
    }
  }

  async write(filePath: string, content: string): Promise<WriteResult> {
    const script = `
const fs = require("fs"), path = require("path");
const filePath = Buffer.from("__PATH__", "base64").toString("utf-8");
const content = Buffer.from("__CONTENT__", "base64").toString("utf-8");
if (fs.existsSync(filePath)) { console.error("Error: File already exists"); process.exit(1); }
const dir = path.dirname(filePath);
if (dir && dir !== ".") fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(filePath, content, "utf-8");`;
    const result = await this.execute(
      buildNodeScript(script, { PATH: toBase64(filePath), CONTENT: toBase64(content) })
    );
    if (result.exitCode !== 0) {
      if (result.output.includes('already exists'))
        return {
          success: false,
          error: `Cannot write to ${filePath} because it already exists. Read and then make an edit, or write to a new path.`,
        };
      return { success: false, error: result.output.trim() || `Failed to write '${filePath}'` };
    }
    return { success: true, path: filePath };
  }

  async edit(filePath: string, oldString: string, newString: string, replaceAll = false): Promise<EditResult> {
    const script = `
const fs = require("fs");
const filePath = Buffer.from("__PATH__", "base64").toString("utf-8");
const oldStr = Buffer.from("__OLD__", "base64").toString("utf-8");
const newStr = Buffer.from("__NEW__", "base64").toString("utf-8");
const replaceAll = __REPLACE_ALL__;
if (!fs.existsSync(filePath)) { console.error("Error: File not found"); process.exit(1); }
let content = fs.readFileSync(filePath, "utf-8");
const count = content.split(oldStr).length - 1;
if (count === 0) process.exit(2);
if (count > 1 && !replaceAll) process.exit(3);
content = replaceAll ? content.split(oldStr).join(newStr) : content.replace(oldStr, newStr);
fs.writeFileSync(filePath, content, "utf-8");
console.log(count);`;
    const result = await this.execute(
      buildNodeScript(script, {
        PATH: toBase64(filePath),
        OLD: toBase64(oldString),
        NEW: toBase64(newString),
        REPLACE_ALL: String(replaceAll),
      })
    );
    if (result.exitCode === 1) return { success: false, error: FILE_NOT_FOUND(filePath) };
    if (result.exitCode === 2) return { success: false, error: STRING_NOT_FOUND(filePath, oldString) };
    if (result.exitCode === 3)
      return {
        success: false,
        error: `Error: String '${oldString}' appears multiple times. Use replaceAll=true to replace all occurrences.`,
      };
    return { success: true, path: filePath, occurrences: parseInt(result.output.trim(), 10) || 1 };
  }

  async grepRaw(pattern: string, path = '/', glob: string | null = null): Promise<GrepMatch[] | string> {
    const script = `
const fs = require("fs"), pathMod = require("path");
const pattern = Buffer.from("__PATTERN__", "base64").toString("utf-8");
const basePath = Buffer.from("__PATH__", "base64").toString("utf-8");
const fileGlob = Buffer.from("__GLOB__", "base64").toString("utf-8");
function walk(dir, base) {
  const r = []; try { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const fp = pathMod.join(dir, e.name); const rp = pathMod.relative(base, fp); if (e.isDirectory()) r.push(...walk(fp, base)); else r.push(rp); } } catch(e) {} return r;
}
function matchGlob(fp, pat) { if (!pat || pat === "**/*") return true; const rx = pat.replace(/\\./g,"\\\\.").replace(/\\*\\*/g,"<<<G>>>").replace(/\\*/g,"[^/]*").replace(/<<<G>>>/g,".*").replace(/\\?/g,"."); return new RegExp("^"+rx+"$").test(fp); }
for (const file of walk(basePath, basePath).filter(f => matchGlob(f, fileGlob)).sort()) {
  try { const lines = fs.readFileSync(pathMod.join(basePath, file), "utf-8").split("\\n"); lines.forEach((l,i) => { if (l.includes(pattern)) console.log(JSON.stringify({path:file,line:i+1,text:l})); }); } catch(e) {}
}`;
    const result = await this.execute(
      buildNodeScript(script, { PATTERN: toBase64(pattern), PATH: toBase64(path), GLOB: toBase64(glob ?? '**/*') })
    );
    return result.output
      .trim()
      .split('\n')
      .filter(Boolean)
      .reduce<GrepMatch[]>((acc, line) => {
        try {
          acc.push(JSON.parse(line));
        } catch {
          /* skip */
        }
        return acc;
      }, []);
  }

  async globInfo(pattern: string, path = '/'): Promise<FileInfo[]> {
    const script = `
const fs = require("fs"), pathMod = require("path");
const basePath = Buffer.from("__PATH__", "base64").toString("utf-8");
const pattern = Buffer.from("__PATTERN__", "base64").toString("utf-8");
function walk(dir, base) { const r=[]; try { for (const e of fs.readdirSync(dir,{withFileTypes:true})) { const fp=pathMod.join(dir,e.name); const rp=pathMod.relative(base,fp); if(e.isDirectory()) r.push(...walk(fp,base)); else r.push(rp); } } catch(e){} return r; }
function matchGlob(fp,pat) { const rx=pat.replace(/\\./g,"\\\\.").replace(/\\*\\*/g,"<<<G>>>").replace(/\\*/g,"[^/]*").replace(/<<<G>>>/g,".*").replace(/\\?/g,"."); return new RegExp("^"+rx+"$").test(fp); }
for (const m of walk(basePath, basePath).filter(f => matchGlob(f, pattern)).sort()) {
  try { const stat=fs.statSync(pathMod.join(basePath,m)); console.log(JSON.stringify({path:m,is_dir:stat.isDirectory(),size:stat.size,modified_at:stat.mtime.toISOString()})); } catch(e) {}
}`;
    const result = await this.execute(buildNodeScript(script, { PATH: toBase64(path), PATTERN: toBase64(pattern) }));
    return result.output
      .trim()
      .split('\n')
      .filter(Boolean)
      .reduce<FileInfo[]>((acc, line) => {
        try {
          acc.push(JSON.parse(line));
        } catch {
          /* skip */
        }
        return acc;
      }, []);
  }
}

@Injectable()
export class SandboxService {}
