import connectPgSimple from "connect-pg-simple";
import { randomBytes } from "crypto";
import session from "express-session";
import db from "../db/connection";

const PgSession = connectPgSimple(session);
const developmentSecret = randomBytes(32).toString("hex");

export const resolveSessionSecret = (env: NodeJS.ProcessEnv): string => {
  if (typeof env.SESSION_SECRET === "string" && env.SESSION_SECRET.trim()) {
    return env.SESSION_SECRET;
  }

  if (env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET must be set to a non-empty value in production",
    );
  }

  return developmentSecret;
};

if (
  !process.env.SESSION_SECRET?.trim() &&
  process.env.NODE_ENV !== "production"
) {
  console.warn(
    "SESSION_SECRET is not set; using a random per-process secret for local development",
  );
}

export const sessionMiddleware = session({
  store: new PgSession({
    // @ts-expect-error connect-pg-simple types do not accept the pg-promise pool
    pool: db.$pool,
    tableName: "session",
  }),
  secret: resolveSessionSecret(process.env),
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 1000 * 60 * 60 * 24 * 7,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  },
});
