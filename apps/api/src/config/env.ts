const localJwtSecret = "local-development-only-secret-change-me";

export function resolveJwtSecret(nodeEnvironment = process.env.NODE_ENV, configuredSecret?: string) {
  const secret = arguments.length > 1 ? configuredSecret : process.env.JWT_SECRET;
  if (
    nodeEnvironment === "production" &&
    (!secret?.trim() || secret.trim() === localJwtSecret)
  ) {
    throw new Error("JWT_SECRET must be set to a non-default value in production.");
  }
  return secret ?? localJwtSecret;
}

export const env = {
  port: Number(process.env.PORT ?? 3001),
  databaseUrl: process.env.DATABASE_URL ?? "postgresql://bugtracker:bugtracker@localhost:5432/bugtracker",
  jwtSecret: resolveJwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "8h",
  corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:5173"
};
