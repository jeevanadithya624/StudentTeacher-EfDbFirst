module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testMatch: ['<rootDir>/src/__tests__/**/*.test.{js,jsx}'],
  transform: { '^.+\\.[jt]sx?$': 'babel-jest' },
  // Stylesheet imports (App.jsx) are replaced with an empty module.
  moduleNameMapper: { '\\.css$': '<rootDir>/jest.cssMock.cjs' }
};
