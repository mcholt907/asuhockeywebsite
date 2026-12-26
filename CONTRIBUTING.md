# Contributing to ASU Hockey Fan Website

Thank you for your interest in contributing to the ASU Hockey Fan Website! We welcome contributions from the community. Please take a moment to review these guidelines.

## Code of Conduct
This project and everyone participating in it is governed by our [Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code.

## How to Contribute

### Reporting Bugs
Before creating bug reports, please check the issue list as you might find out that you don't need to create one. When you are creating a bug report, please include as many details as possible:

* **Use a clear and descriptive title**
* **Describe the exact steps which reproduce the problem**
* **Provide specific examples to demonstrate the steps**
* **Describe the behavior you observed after following the steps**
* **Explain which behavior you expected to see instead and why**
* **Include screenshots if possible**
* **Include your environment details** (browser, OS, etc.)

### Suggesting Enhancements
Enhancement suggestions are tracked as GitHub issues. When creating an enhancement suggestion, please include:

* **Use a clear and descriptive title**
* **Provide a step-by-step description of the suggested enhancement**
* **Provide specific examples to demonstrate the steps**
* **Describe the current behavior and expected behavior**
* **Explain why this enhancement would be useful**

### Pull Requests
* Open your PR against `main`
* Use clear, descriptive commit messages
* Reference related issues in your PR description
* Test your changes thoroughly before submitting
* Keep pull requests focused on a single feature or bug fix

## Development Setup
1. Fork the repository on GitHub
2. Clone your fork and create a branch:
   ```bash
   git clone https://github.com/<your-username>/asuhockeywebsite.git
   cd asuhockeywebsite
   git checkout -b my-change
   ```
3. Install the dependencies and start both servers by following [Getting started](README.md#getting-started) in the README
4. Before opening a pull request, run the type check and both unit test suites:
   ```bash
   npm run typecheck
   npm test
   npx jest --config jest.server.config.js
   ```

GitHub Actions runs the build, both unit test suites and the Chromium end-to-end tests on every pull request to `main`. It also runs a dependency audit, which doesn't block merging.

## Style Guidelines
* Follow the existing code style in the project
* For anything visible, follow the [design system](docs/plans/2026-12-26-design-system.md) and use its shared components
* Write meaningful commit messages
* Keep code clean and well-commented
* Test your code before submitting

## Questions?
Feel free to open an issue with the `question` label if you have any questions.

Thank you for contributing!
