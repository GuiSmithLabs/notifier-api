// ESM (package.json "type": "module"): run with `node --experimental-vm-modules` (see the "test" script)
export default {
  preset: "ts-jest/presets/default-esm",
  testEnvironment: "node",
  roots: ["<rootDir>/src"],
  testRegex: ".*\\.test\\.ts$",
  extensionsToTreatAsEsm: [".ts"],
  // Source imports use the .js extension (nodenext); Jest must resolve the matching .ts file
  moduleNameMapper: { "^(\\.{1,2}/.*)\\.js$": "$1" },
  transform: {
    "^.+\\.ts$": ["ts-jest", { useESM: true, tsconfig: "tsconfig.json" }],
  },
  // Only the files that already have unit tests. Widen this list as tests are added to the
  // other modules (project, token, smtp-*): the Tier A target for this project is 50% globally.
  collectCoverageFrom: [
    "src/modules/auth/auth.service.ts",
    "src/modules/auth/auth.cookie.ts",
    "src/modules/user/user.service.ts",
    "src/modules/user/user.dto.ts",
  ],
  coverageThreshold: { global: { lines: 70 } },
};
