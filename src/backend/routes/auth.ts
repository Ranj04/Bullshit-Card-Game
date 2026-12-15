import express from "express";
import { Auth } from "../db";

const router = express.Router();
const INVALID_CREDENTIALS = "Invalid username or password";
const SIGNUP_FAILURE =
  "Could not create account. The username or email may already be in use.";
const SERVER_FAILURE = "Something went wrong. Please try again.";

// PostgreSQL unique_violation: the username or email is already taken.
const isUniqueViolation = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  (error as { code?: unknown }).code === "23505";

const isInvalidCredentials = (error: unknown): boolean =>
  error instanceof Error && error.message === INVALID_CREDENTIALS;

const establishSession = async (
  request: express.Request,
  user: NonNullable<express.Request["session"]["user"]>,
): Promise<void> => {
  await new Promise<void>((resolve, reject) => {
    request.session.regenerate((error) => {
      if (error) reject(error);
      else resolve();
    });
  });

  request.session.user = user;

  await new Promise<void>((resolve, reject) => {
    request.session.save((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
};

// SIGN UP

router.get("/signup", async (_request, response) => {
  response.render("auth/signup");
});

router.post("/signup", async (request, response) => {
  const { username, email, password } = request.body;

  if (
    typeof username !== "string" ||
    username.length < 3 ||
    username.length > 50 ||
    !/^[A-Za-z0-9_]+$/.test(username)
  ) {
    response.status(400).render("auth/signup", {
      error:
        "Username must be 3-50 characters and contain only letters, numbers, or underscores.",
    });
    return;
  }

  if (
    typeof email !== "string" ||
    email.length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    response.status(400).render("auth/signup", {
      error: "Enter a valid email address of 100 characters or fewer.",
    });
    return;
  }

  if (
    typeof password !== "string" ||
    Buffer.byteLength(password, "utf8") < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    response.status(400).render("auth/signup", {
      error: "Password must be between 8 and 72 bytes.",
    });
    return;
  }

  try {
    const user = await Auth.signup(username, email, password);
    await establishSession(request, user);
    response.redirect("/lobby");
  } catch (error) {
    if (isUniqueViolation(error)) {
      response.status(400).render("auth/signup", { error: SIGNUP_FAILURE });
      return;
    }
    console.error("Signup failed:", error);
    response.status(500).render("auth/signup", { error: SERVER_FAILURE });
  }
});

// LOGIN

router.get("/login", async (_request, response) => {
  response.render("auth/login");
});

router.post("/login", async (request, response) => {
  const { username, password } = request.body;

  if (typeof username !== "string" || typeof password !== "string") {
    response.status(401).render("auth/login", { error: INVALID_CREDENTIALS });
    return;
  }

  try {
    const user = await Auth.login(username, password);
    await establishSession(request, user);
    response.redirect("/lobby");
  } catch (error) {
    if (isInvalidCredentials(error)) {
      response.status(401).render("auth/login", { error: INVALID_CREDENTIALS });
      return;
    }
    console.error("Login failed:", error);
    response.status(500).render("auth/login", { error: SERVER_FAILURE });
  }
});

// LOGOUT

router.post("/logout", async (request, response) => {
  await new Promise((resolve, reject) => {
    request.session.destroy((err) => {
      if (err) {
        reject(err);
      } else {
        resolve("");
      }
    });
  }).catch((error) => console.error(error));

  response.redirect("/");
});

export default router;
