/** 순수함수만 테스트한다. 컴포넌트 테스트는 두지 않는다 (CLAUDE.md §4) */

/** @type {import('jest').Config} */
const config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/$1' },
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      // Next용 tsconfig는 module=esnext다. jest는 commonjs로 돌린다 — package.json에 "type"이 없으니 node16은 CJS를 낸다.
      // TS 6은 출력 기준(rootDir)을 추측하지 않고 `node`(node10) 해석을 막는다
      {
        tsconfig: {
          module: 'node16',
          moduleResolution: 'node16',
          rootDir: import.meta.dirname,
          jsx: 'react-jsx',
        },
      },
    ],
  },
  testEnvironment: 'node',
};

export default config;
