import { execSync } from 'node:child_process';
import { runnerImport } from 'vite';
import { defineConfig, type Plugin } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';
import pkg from './package.json' with { type: 'json' };

/** "1.0.0+3028bea", with "-dirty" for uncommitted changes; just the version outside git. */
function buildId(): string {
  try {
    const commit = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
    const dirty = execSync('git status --porcelain', { encoding: 'utf8' }).trim() !== '';
    return `${pkg.version}+${commit}${dirty ? '-dirty' : ''}`;
  } catch {
    return pkg.version;
  }
}

/** dist/describe.json next to index.html: manual and patch schema for assistants (src/embed/describe.ts). */
const describeJson = (): Plugin => ({
  name: 'fotosim-describe',
  apply: 'build',
  async generateBundle() {
    // Loaded through Vite (not imported above) so the config itself stays plain.
    type Mod = typeof import('./src/embed/describe');
    const { describe } = (await runnerImport<Mod>('/src/embed/describe.ts', { configFile: false, logLevel: 'silent' })).module;
    this.emitFile({ type: 'asset', fileName: 'describe.json', source: `${JSON.stringify(describe(buildId()), null, 2)}\n` });
  },
});

// Everything (JS, CSS, SVG) is inlined into a single dist/index.html.
export default defineConfig({
  plugins: [viteSingleFile(), describeJson()],
  build: {
    target: 'es2020',
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    // No modulepreload polyfill: it contains a fetch() (never called here, but the build must
    // make no requests at all – embedding pages rely on that).
    modulePreload: { polyfill: false },
  },
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
