import { defineConfig } from 'vitest/config';

export default defineConfig({
  // GitHub Pages는 주소 뒤에 저장소 이름이 붙으므로 파일을 상대 경로로 부른다.
  base: './',
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
    coverage: {
      include: ['src/domain/**', 'src/flow/**', 'src/random.ts', 'src/location.ts', 'src/scene/{color,couple,fit,sprites}.ts', 'scripts/{minutes,stations}.ts'],
      thresholds: { lines: 100, functions: 100, statements: 100, branches: 100 },
    },
  },
});
