export const FILE_NOT_FOUND = (path: string) => `Error: File '${path}' not found`;
export const FILE_ALREADY_EXISTS = (path: string) => `Error: File '${path}' already exists`;
export const INVALID_PATH = (path: string) => `Error: Invalid path '${path}'`;
export const PERMISSION_DENIED = (path: string) => `Error: Permission denied for '${path}'`;
export const STRING_NOT_FOUND = (path: string, str: string) => `Error: String '${str}' not found in file '${path}'`;
export const SYSTEM_REMINDER_FILE_EMPTY = `[System reminder: This file is empty. If this is unexpected, consider writing content to it first.]`;
