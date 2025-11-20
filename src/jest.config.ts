import type { Config } from 'jest';

const config: Config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$', // looks for *.spec.ts test files
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest', // compile TS using ts-jest
  },
  collectCoverageFrom: ['**/*.(t|j)s'],
  coverageDirectory: '../coverage',
  testEnvironment: 'node', // environment for Node.js apps
};

export default config;
