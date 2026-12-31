import "server-only";
import postgres from "postgres";

type Sql = postgres.Sql;
const g = globalThis as unknown as { __sql?: Sql };

function conectar(): Sql {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não definida.");
  return postgres(url, { max: 2, idle_timeout: 10, connect_timeout: 10, ssl: "prefer", onnotice: () => {} });
}

/** Conexão única por instância, criada só no primeiro uso (o build não precisa do banco). */
export function db(): Sql {
  return (g.__sql ??= conectar());
}
export type Tx = postgres.TransactionSql;
