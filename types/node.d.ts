// The little of Node that vite.config.ts uses (no @types/node dependency for one call).
declare module 'node:child_process' {
  export function execSync(command: string, options: { encoding: 'utf8' }): string;
}
