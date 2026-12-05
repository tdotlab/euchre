import { extname } from "node:path";

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith(".") && !extname(specifier)) {
    try {
      return await nextResolve(`${specifier}.ts`, context, nextResolve);
    } catch {
      // Let Node produce its normal resolution error for non-TypeScript imports.
    }
  }
  return nextResolve(specifier, context, nextResolve);
}
