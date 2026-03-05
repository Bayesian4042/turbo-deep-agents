import type { FileData, FileInfo, GrepMatch } from '../types';

const now = () => new Date().toISOString();

/** Create a new FileData from a content string. */
export function createFileData(content: string): FileData {
  const ts = now();
  return { content: content.split('\n'), created_at: ts, modified_at: ts };
}

/** Update existing FileData with new content, preserving created_at. */
export function updateFileData(existing: FileData, newContent: string): FileData {
  return { ...existing, content: newContent.split('\n'), modified_at: now() };
}

/** Convert FileData back to a single string. */
export function fileDataToString(fileData: FileData): string {
  return fileData.content.join('\n');
}

/**
 * Format file content with line numbers for agent readability.
 * Returns lines `[offset, offset+limit)` (1-indexed offset).
 */
export function formatReadResponse(fileData: FileData, offset: number, limit: number): string {
  const lines = fileData.content;
  const start = Math.max(0, offset);
  const slice = lines.slice(start, start + limit);
  const numbered = slice.map((line, i) => `${start + i + 1}: ${line}`).join('\n');

  if (lines.length > start + limit) {
    return `${numbered}\n... (${lines.length - (start + limit)} more lines)`;
  }
  return numbered;
}

/**
 * Replace oldString with newString in content.
 * Returns [newContent, occurrences] on success, or an error string on failure.
 */
export function performStringReplacement(
  content: string,
  oldString: string,
  newString: string,
  replaceAll: boolean
): [string, number] | string {
  if (!content.includes(oldString)) {
    return `Error: old_string not found in file`;
  }

  if (replaceAll) {
    const occurrences = content.split(oldString).length - 1;
    return [content.split(oldString).join(newString), occurrences];
  }

  const idx = content.indexOf(oldString);
  return [content.slice(0, idx) + newString + content.slice(idx + oldString.length), 1];
}

/**
 * Glob search over a files map.
 * Returns newline-separated matching paths, or "No files found".
 */
export function globSearchFiles(files: Record<string, FileData>, pattern: string, searchPath: string): string {
  const matches = Object.keys(files).filter((p) => {
    if (searchPath !== '/' && !p.startsWith(searchPath)) return false;
    return matchGlob(pattern, p);
  });
  return matches.length > 0 ? matches.join('\n') : 'No files found';
}

/**
 * Grep over a files map, returning structured matches.
 */
export function grepMatchesFromFiles(
  files: Record<string, FileData>,
  pattern: string,
  searchPath: string,
  glob: string | null
): GrepMatch[] | string {
  let regex: RegExp;
  try {
    regex = new RegExp(pattern);
  } catch {
    return `Error: invalid regex pattern: ${pattern}`;
  }

  const results: GrepMatch[] = [];
  for (const [filePath, file] of Object.entries(files)) {
    if (searchPath !== '/' && !filePath.startsWith(searchPath)) continue;
    if (glob && !matchGlob(glob, filePath)) continue;
    file.content.forEach((line, i) => {
      if (regex.test(line)) results.push({ path: filePath, line: i + 1, text: line });
    });
  }
  return results;
}

/**
 * Minimal glob matching: supports `**`, `*`, `?` wildcards.
 */
function matchGlob(pattern: string, filePath: string): boolean {
  const regexStr = pattern
    .replace(/[.+^${}()|[\]\\]/g, '\\$&') // escape regex special chars (not * or ?)
    .replace(/\*\*/g, '§DOUBLE§') // protect **
    .replace(/\*/g, '[^/]*') // * matches within segment
    .replace(/§DOUBLE§/g, '.*') // ** matches across segments
    .replace(/\?/g, '[^/]'); // ? matches single non-slash char
  return new RegExp(`^${regexStr}$`).test(filePath);
}

/** Compute FileInfo for a list of paths from the files map. */
export function toFileInfoList(files: Record<string, FileData>, paths: string[]): FileInfo[] {
  return paths.map((p) => {
    const fd = files[p];
    return { path: p, is_dir: false, size: fd ? fileDataToString(fd).length : 0, modified_at: fd?.modified_at };
  });
}

/**
 * Return a system reminder if content is empty, otherwise undefined.
 * Used by read() implementations to signal empty files to the agent.
 */
export function checkEmptyContent(content: string): string | undefined {
  if (content.trim().length === 0) {
    return '[System reminder: This file is empty. If this is unexpected, consider writing content to it first.]';
  }
  return undefined;
}

/**
 * Format an array of lines with 1-indexed line numbers, starting at startLine.
 */
export function formatContentWithLineNumbers(lines: string[], startLine: number): string {
  return lines.map((line, i) => `${String(startLine + i).padStart(6, ' ')}\t${line}`).join('\n');
}
