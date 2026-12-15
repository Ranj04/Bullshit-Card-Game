import express from "express";
import path from "path";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  authLogin: vi.fn(),
  authSignup: vi.fn(),
  chatCreate: vi.fn(),
  chatList: vi.fn(),
  gamesCreate: vi.fn(),
  gamesGetById: vi.fn(),
  gamesGetWaiting: vi.fn(),
  playersJoin: vi.fn(),
  playersLeave: vi.fn(),
  playersGetInGame: vi.fn(),
  playersGetPlayers: vi.fn(),
}));

vi.mock("../src/backend/db", () => ({
  Auth: {
    login: mocks.authLogin,
    signup: mocks.authSignup,
  },
  Chat: {
    create: mocks.chatCreate,
    list: mocks.chatList,
  },
  Games: {
    create: mocks.gamesCreate,
    getById: mocks.gamesGetById,
    getWaiting: mocks.gamesGetWaiting,
  },
  GamePlayers: {
    join: mocks.playersJoin,
    leave: mocks.playersLeave,
    getPlayerInGame: mocks.playersGetInGame,
    getPlayers: mocks.playersGetPlayers,
  },
}));

import authRouter from "../src/backend/routes/auth";
import chatRouter from "../src/backend/routes/chat";
import gamesRouter from "../src/backend/routes/games";

const testUser = {
  id: 7,
  username: "tester",
  email: "tester@example.com",
  created_at: new Date(),
};

const dispatch = async (
  app: express.Express,
  method: "GET" | "POST",
  url: string,
  body?: object,
) => {
  const agent = request(app);
  const response =
    method === "GET" ? await agent.get(url) : await agent.post(url).send(body);
  return {
    status: response.status,
    text: response.text,
    headers: response.headers as Record<string, string>,
  };
};

const createTestApp = () => {
  const app = express();
  app.set("views", path.join(process.cwd(), "src/backend/views"));
  app.set("view engine", "ejs");
  app.set("io", { emit: vi.fn() });
  app.use(express.json());
  app.use((req, _res, next) => {
    req.session = {
      regenerate: (callback) => callback(),
      save: (callback) => callback(),
      destroy: (callback) => callback(),
    } as typeof req.session;
    next();
  });
  app.use("/auth", authRouter);
  app.use("/games", (req, _res, next) => {
    req.session.user = testUser;
    next();
  });
  app.use("/games", gamesRouter);
  app.use("/chat", (req, _res, next) => {
    req.session.user = testUser;
    next();
  });
  app.use("/chat", chatRouter);
  app.use((_req, res) => res.sendStatus(404));
  return app;
};

describe("route validation and authentication behavior", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.authLogin.mockRejectedValue(
      new Error("Invalid username or password"),
    );
  });

  it("shows only the generic login error", async () => {
    const response = await dispatch(createTestApp(), "POST", "/auth/login", {
      username: "tester",
      password: "wrong-password",
    });

    expect(response.status).toBe(401);
    expect(response.text).toContain("Invalid username or password");
  });

  it("reports a database failure during login as a server error without leaking it", async () => {
    mocks.authLogin.mockRejectedValue(new Error("database connection leaked"));
    const response = await dispatch(createTestApp(), "POST", "/auth/login", {
      username: "tester",
      password: "wrong-password",
    });

    expect(response.status).toBe(500);
    expect(response.text).not.toContain("database connection leaked");
    expect(response.text).not.toContain("Invalid username or password");
  });

  it("treats a duplicate username or email as a signup error", async () => {
    mocks.authSignup.mockRejectedValue(
      Object.assign(
        new Error("duplicate key value violates unique constraint"),
        {
          code: "23505",
        },
      ),
    );
    const response = await dispatch(createTestApp(), "POST", "/auth/signup", {
      username: "tester",
      email: "tester@example.com",
      password: "password123",
    });

    expect(response.status).toBe(400);
    expect(response.text).toContain("may already be in use");
    expect(response.text).not.toContain("duplicate key");
  });

  it("reports other signup failures as a server error", async () => {
    mocks.authSignup.mockRejectedValue(new Error("connection refused"));
    const response = await dispatch(createTestApp(), "POST", "/auth/signup", {
      username: "tester",
      email: "tester@example.com",
      password: "password123",
    });

    expect(response.status).toBe(500);
    expect(response.text).not.toContain("connection refused");
  });

  it.each([
    ["empty", { message: "   " }],
    ["too long", { message: "x".repeat(501) }],
    ["non-string", { message: 42 }],
  ])("rejects %s chat messages", async (_label, body) => {
    const response = await dispatch(createTestApp(), "POST", "/chat", body);
    expect(response.status).toBe(400);
    expect(mocks.chatCreate).not.toHaveBeenCalled();
  });

  it.each([
    ["too few", { name: "Game", maxPlayers: 1 }],
    ["too many", { name: "Game", maxPlayers: 7 }],
    ["not numeric", { name: "Game", maxPlayers: "abc" }],
    ["empty name", { name: "   ", maxPlayers: 4 }],
  ])("rejects games with %s", async (_label, body) => {
    const response = await dispatch(createTestApp(), "POST", "/games", body);
    expect(response.status).toBe(400);
    expect(mocks.gamesCreate).not.toHaveBeenCalled();
  });

  it.each(["join", "leave"])(
    "rejects a non-numeric game id for %s",
    async (action) => {
      const response = await dispatch(
        createTestApp(),
        "POST",
        `/games/not-a-number/${action}`,
      );
      expect(response.status).toBe(400);
    },
  );

  it("redirects when the locked join returns an existing member", async () => {
    mocks.gamesGetById.mockResolvedValue({ id: 12, state: "waiting" });
    mocks.playersJoin.mockResolvedValue({
      game_id: 12,
      user_id: testUser.id,
    });

    const response = await dispatch(createTestApp(), "POST", "/games/12/join");

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe("/games/12");
    expect(mocks.playersJoin).toHaveBeenCalledWith(12, testUser.id);
    expect(mocks.playersGetInGame).not.toHaveBeenCalled();
  });

  it("makes logout POST-only", async () => {
    const app = createTestApp();
    const getResponse = await dispatch(app, "GET", "/auth/logout");
    const postResponse = await dispatch(app, "POST", "/auth/logout");

    expect(getResponse.status).toBe(404);
    expect(postResponse.status).toBe(302);
    expect(postResponse.headers.location).toBe("/");
  });
});
