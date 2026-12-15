import bcrypt from "bcrypt";
import db from "../connection";
import type { SecureUser, User } from "../../types/types";
import { SIGNUP, LOGIN } from "./sql";

const INVALID_CREDENTIALS = "Invalid username or password";
const DUMMY_PASSWORD_HASH =
  "$2b$10$jkkkhCGou0LQcPUoPbHB1OU6SAEVyPn6z3QnY6A3gV/lQyKiMsgDy";

const signup = async (
  username: string,
  email: string,
  clearTextPassword: string,
) => {
  // create record in db
  // with encrypted password
  // ensure username is unique
  const password = await bcrypt.hash(clearTextPassword, 10);

  return await db.one<User>(SIGNUP, [username, email, password]);
};
const login = async (username: string, clearTextPassword: string) => {
  const secureUser = await db.oneOrNone<SecureUser>(LOGIN, username);
  const passwordMatches = await bcrypt.compare(
    clearTextPassword,
    secureUser?.password ?? DUMMY_PASSWORD_HASH,
  );

  if (secureUser && passwordMatches) {
    const { id, username, email, created_at } = secureUser;
    return { id, username, email, created_at };
  }

  throw new Error(INVALID_CREDENTIALS);
};

export { INVALID_CREDENTIALS, login, signup };
