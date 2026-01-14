# Contributing to Kubey

Thank you for your interest in contributing to Kubey! This document provides guidelines and information for contributors.

## Code of Conduct

By participating in this project, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md). Please read it before contributing.

## How to Contribute

### Reporting Bugs

Before creating a bug report, please check existing issues to avoid duplicates. When creating a bug report, include:

- A clear, descriptive title
- Steps to reproduce the issue
- Expected behavior vs actual behavior
- Your environment (OS, browser, Kubernetes version, etc.)
- Screenshots or logs if applicable

### Suggesting Features

Feature requests are welcome! Please:

- Check existing issues/discussions for similar requests
- Provide a clear use case for the feature
- Explain how it would benefit other users

### Pull Requests

1. **Fork the repository** and create your branch from `main`
2. **Set up your development environment**:
   ```bash
   # Frontend
   cd web
   npm install
   npm run dev

   # Backend
   cd api
   go mod download
   go run cmd/api/main.go
   ```
3. **Make your changes** following our coding standards
4. **Test your changes** thoroughly
5. **Commit your changes** with clear, descriptive messages
6. **Push to your fork** and submit a pull request

### Commit Messages

- Use clear, descriptive commit messages
- Start with a verb (Add, Fix, Update, Remove, etc.)
- Reference issues when applicable (e.g., "Fix #123: resolve login redirect")

## Development Setup

### Prerequisites

- Go 1.24+
- Node.js 20+
- Access to a Kubernetes cluster (minikube, kind, or remote)

### Project Structure

```
kubey/
├── api/          # Go backend (Gin framework)
├── web/          # React frontend (Vite + TypeScript)
├── site/         # Marketing website (Next.js)
└── deploy/       # Deployment manifests
```

### Running Locally

```bash
# Terminal 1: Backend
cd api
cp .env.example .env  # Configure as needed
go run cmd/api/main.go

# Terminal 2: Frontend
cd web
npm install
npm run dev
```

## Coding Standards

### Go (Backend)

- Follow standard Go conventions and `go fmt`
- Use meaningful variable and function names
- Handle errors appropriately
- Add comments for exported functions

### TypeScript/React (Frontend)

- Use TypeScript strict mode
- Follow the existing component patterns
- Use the `@/*` import alias for src/ imports
- Use `cn()` helper for Tailwind class merging
- Prefer functional components with hooks

### General

- Keep PRs focused and reasonably sized
- Write self-documenting code where possible
- Don't introduce new dependencies without discussion

## Testing

### Backend

```bash
cd api
go test ./...
```

### Frontend

```bash
cd web
npm run lint
npm run build  # Type checking included
```

## Questions?

- Open a [GitHub Discussion](https://github.com/justinbehncodes/kubey/discussions) for questions
- Check existing issues and discussions first
- Be patient and respectful

## License

By contributing to Kubey, you agree that your contributions will be licensed under the Apache License 2.0.
