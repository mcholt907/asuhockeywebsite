module.exports = {
  testEnvironment: 'node',
  testRegex: '[/\\\\]__tests__[/\\\\][^/\\\\]+\\.test\\.js$',
  testPathIgnorePatterns: ['[/\\\\]src[/\\\\]'],
  // Server code runs untransformed, except css-what (pulled in by cheerio),
  // which ships ESM only: Jest can't require() it without
  // --experimental-vm-modules, so babel-jest converts just that package.
  transform: {
    '[/\\\\]node_modules[/\\\\]css-what[/\\\\].+\\.js$': 'babel-jest',
  },
  transformIgnorePatterns: ['[/\\\\]node_modules[/\\\\](?!css-what[/\\\\])'],
  setupFiles: ['./jest.server.setup.js'],
};
