# Shared Types Package

This workspace is reserved for shared TypeScript types used by the frontend and backend.

## Files

- `src/auth.ts`: Shared auth-related type definitions.
- `src/index.ts`: Package export entry point.
- `package.json`: Workspace package configuration.
- `tsconfig.json`: TypeScript config for this package.

## When To Use It

Put types here when both `apps/web` and `apps/api` need the same contract. For example, shared auth payloads, API response shapes, or enums that should not be duplicated.
