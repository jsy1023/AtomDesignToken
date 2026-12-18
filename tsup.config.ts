import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    themes: 'src/themes.ts',
    cli: 'src/cli.ts',
    node: 'src/node.ts'
  },
  format: ['cjs', 'esm'],
  dts: true,
  clean: true,
  sourcemap: true,
  treeshake: true,
  outDir: 'dist',
  target: 'node18',
  tsconfig: 'tsconfig.build.json',
  external: ['react', 'react-dom', 'esbuild']
});
