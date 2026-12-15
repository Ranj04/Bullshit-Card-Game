import { MigrationBuilder } from "node-pg-migrate";

// The games migration declared `default: "'waiting'"`. node-pg-migrate
// escapes string defaults, so the column default became the literal text
// 'waiting' including the quotes. New games then never matched
// state = 'waiting', so they did not show in the lobby and could not be
// joined. This only fixes the default for new rows; it does not rewrite
// existing games.
export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.alterColumn("games", "state", { default: "waiting" });
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.alterColumn("games", "state", { default: "'waiting'" });
}
