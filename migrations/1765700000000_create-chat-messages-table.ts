import { MigrationBuilder, PgType } from "node-pg-migrate";

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createTable(
    "chat_messages",
    {
      id: "id",
      user_id: {
        type: PgType.INTEGER,
        notNull: true,
        references: "users",
        onDelete: "CASCADE",
      },
      message: {
        type: PgType.TEXT,
        notNull: true,
      },
      created_at: {
        type: PgType.TIMESTAMP,
        notNull: true,
        default: pgm.func("current_timestamp"),
      },
    },
    { ifNotExists: true },
  );

  pgm.createIndex("chat_messages", "created_at", { ifNotExists: true });
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable("chat_messages");
}
