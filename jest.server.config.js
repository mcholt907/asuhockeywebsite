module.exports = {
  testEnvironment: 'node',
  testRegex: '[/\\\\]__tests__[/\\\\][^/\\\\]+\\.test\\.js$',
  testPathIgnorePatterns: ['[/\\\\]src[/\\\\]'],
  // Server code runs untransformed, except the ESM-only packages cheerio
  // pulls in (css-what, parse5 and parse5's entities): Jest can't require()
  // them without --experimental-vm-modules, so babel-jest converts just those.
  transform: {
    '[/\\\\]node_modules[/\\\\](css-what|parse5|entities)[/\\\\].+\\.js$': 'babel-jest',
  },
  transformIgnorePatterns: [
    '[/\\\\]node_modules[/\\\\](?!(css-what|parse5|entities)[/\\\\])',
  ],
  setupFiles: ['./jest.server.setup.js'],
};
