# Bullshit Card Game

A multiplayer lobby for the Bullshit card game, built with Node.js, Express, Socket.io and PostgreSQL. Accounts, game rooms and live lobby chat work today; the card play itself is not built yet (see [Status](#status)).

![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.io-4.8-010101?logo=socket.io&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)

## About The Game

**Bullshit** (also known as "Cheat" or "I Doubt It") is a classic bluffing card game where players try to get rid of all their cards by playing them face-down and announcing their rank. Other players can challenge if they suspect someone is lying!

### Game Rules (planned, not implemented yet)
- Players take turns playing 1-4 cards face-down, announcing the rank (e.g., "Two 7s")
- Ranks must be played in sequence (Aces, 2s, 3s... Kings, then back to Aces)
- **Bluff:** You can lie about the cards you're playing
- **Challenge:** Call "Bullshit!" if you think someone is lying
  - If you're right: the liar picks up the entire pile
  - If you're wrong: you pick up the pile
- **Win:** First player to empty their hand wins!

## Status

### Working today
- **Accounts**: sign up, log in and log out, with bcrypt-hashed passwords and sessions stored in PostgreSQL
- **Game lobby**: list open games, create a game (2-6 players), join and leave games
- **Game room page**: shows the game's players and seats while it waits for players
- **Lobby chat**: messages are saved to PostgreSQL, broadcast to connected players over Socket.io, and the recent history loads when you open the lobby
- **Layout**: CSS with a few breakpoints for smaller screens

### Planned
- Dealing cards, taking turns, playing cards face down and calling "Bullshit" (the game page shows "Start Game (Coming Soon)")
- Live game-state updates over Socket.io
- In-game chat (the game page has a chat panel, but it is not wired up)

### Technical Highlights
- **TypeScript** across the backend, frontend and shared types
- **PostgreSQL** with node-pg-migrate migrations
- **Sessions** in signed cookies, stored in PostgreSQL (connect-pg-simple)
- **Socket.io** for the lobby chat broadcast
- **Vite** for the frontend bundle

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Runtime** | Node.js 22+ |
| **Framework** | Express 5 |
| **Language** | TypeScript |
| **Database** | PostgreSQL |
| **Real-time** | Socket.io |
| **Templating** | EJS |
| **Styling** | CSS3 with Custom Properties |
| **Build Tool** | Vite |
| **Auth** | bcrypt + express-session |

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Client                               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │   EJS Views │  │  Socket.io  │  │   Vite Bundle (TS)  │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Express Server                            │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────────┐  │
│  │  Routes  │  │  Session │  │ Socket.io│  │  Middleware │  │
│  └──────────┘  └──────────┘  └──────────┘  └─────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      PostgreSQL                              │
│  ┌───────┐ ┌───────┐ ┌──────────────┐ ┌───────────────┐      │
│  │ users │ │ games │ │ game_players │ │ chat_messages │ ...  │
│  └───────┘ └───────┘ └──────────────┘ └───────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

## Getting Started

### Prerequisites
- Node.js 22+ (the TypeScript migrations rely on Node's built-in type stripping)
- PostgreSQL 14+
- npm

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Ranj04/Bullshit-Card-Game.git
   cd Bullshit-Card-Game
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # then edit DATABASE_URL (and SESSION_SECRET if you like)
   ```
   Outside production, a missing `SESSION_SECRET` falls back to a random per-process secret (sessions reset on restart). With `NODE_ENV=production` the server refuses to start without one.

4. **Create the database**
   ```bash
   createdb bullshit_game
   ```

5. **Run migrations**
   ```bash
   npm run migrate:up
   ```

6. **Start development server**
   ```bash
   npm run dev
   ```

7. **Open in browser**
   ```
   http://localhost:3000
   ```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with hot reload |
| `npm run build` | Build for production into `dist/` |
| `npm start` | Run migrations, then the production server with `NODE_ENV=production` (needs `npm run build` first and `SESSION_SECRET` set) |
| `npm test` | Run the vitest test suite (no database needed) |
| `npm run typecheck` | Type-check the backend, frontend and shared code |
| `npm run lint` | Run ESLint |
| `npm run migrate:up` | Run database migrations |
| `npm run migrate:down` | Rollback last migration |

## Project Structure

```
├── src/
│   ├── backend/
│   │   ├── config/        # Session configuration
│   │   ├── db/            # Database connection & queries
│   │   ├── lib/           # Utilities (logger)
│   │   ├── middleware/    # Auth middleware
│   │   ├── routes/        # API routes
│   │   ├── sockets/       # Socket.io handlers
│   │   ├── views/         # EJS templates
│   │   └── server.ts      # Entry point
│   ├── frontend/
│   │   ├── styles/        # CSS stylesheets
│   │   └── *.ts           # Client-side TypeScript
│   └── shared/            # Shared types
├── migrations/            # Database migrations
├── scripts/               # Build scripts
└── test/                  # Vitest tests
```

## Database Schema

```sql
users          → User accounts (id, username, email, password [bcrypt hash], created_at)
games          → Game instances (id, name, created_by, state, max_players, current_turn, current_rank)
game_players   → Player-game relationships (game_id, user_id, hand, position)
chat_messages  → Lobby chat (user_id, message, created_at)
messages       → Per-game chat (user_id, game_id, message); created but not used yet
session        → Express sessions (connect-pg-simple)
```

## Deployment

This project is configured for deployment on Railway:

1. Connect your GitHub repository to Railway
2. Add a PostgreSQL database
3. Set environment variables:
   - `DATABASE_PUBLIC_URL` (auto-set by Railway)
   - `SESSION_SECRET` (required: the server refuses to start in production without it; generate one with `openssl rand -hex 32`)
   - `NODE_ENV=production` (`npm start` also sets it for the server process)
4. Deploy. `npm start` runs pending migrations before starting the server.

## License

This project is licensed under the ISC License.

---

<p align="center">
  Built with ♠ ♥ ♣ ♦ by <a href="https://github.com/Ranj04">Ranjiv</a>
</p>
