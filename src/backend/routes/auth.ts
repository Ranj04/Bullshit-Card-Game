import express from "express";
import { Auth } from "../db";

const router = express.Router();
const INVALID_CREDENTIALS = "Invalid username or password";
const SIGNUP_FAILURE =
  "Could not create account. The username or email may already be in use.";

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
  } catch {
    response.status(400).render("auth/signup", { error: SIGNUP_FAILURE });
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
  } catch {
    response.status(401).render("auth/login", { error: INVALID_CREDENTIALS });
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
