// Aplica os arquivos de migrations/ em ordem, cada um uma única vez.
// Nunca apaga nada: se achar tabelas de outro sistema com os mesmos nomes, para e avisa.
import { readdir, readFile } from "node:fs/promises";
import postgres from "postgres";

// Versões de teste da Vercel nunca mexem no banco da loja.
if (process.argv.includes("--so-producao") && process.env.VERCEL_ENV !== "production") { console.log("Fora de produção: migração pulada."); process.exit(0); }

const url = process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL não definida."); process.exit(1); }
const sql = postgres(url, { max: 1, ssl: "prefer", connect_timeout: 15, onnotice: () => {} });

try {
  const pasta = new URL("../migrations/", import.meta.url);
  const arquivos = (await readdir(pasta)).filter((f) => /\.(sql|mjs)$/.test(f)).sort();
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(7203114)`;
    const existentes = (await tx`select tablename from pg_tables where schemaname = current_schema()`).map((t) => t.tablename);
    const [ssl] = await tx`select coalesce((select ssl from pg_stat_ssl where pid = pg_backend_pid()), false) as ativo, current_setting('server_version') as versao`;
    console.log(`Postgres ${ssl.versao}, TLS ${ssl.ativo ? "ativo" : "INATIVO"}, tabelas existentes: ${existentes.length}`);
    if (!existentes.includes("_migracoes_loja")) {
      const minhas = [];
      for (const f of arquivos) for (const m of (await readFile(new URL(f, pasta), "utf8")).matchAll(/create table (\w+)/g)) minhas.push(m[1]);
      const choque = existentes.filter((t) => minhas.includes(t));
      if (choque.length) throw new Error(`O banco já tem tabelas com estes nomes: ${choque.join(", ")}. Nada foi alterado.`);
      await tx`create table _migracoes_loja (nome text primary key, aplicada_em timestamptz not null default now())`;
    }
    const feitas = new Set((await tx`select nome from _migracoes_loja`).map((r) => r.nome));
    for (const f of arquivos) {
      if (feitas.has(f)) continue;
      if (f.endsWith(".mjs")) await (await import(new URL(f, pasta).href)).default(tx);
      else await tx.unsafe(await readFile(new URL(f, pasta), "utf8"));
      await tx`insert into _migracoes_loja (nome) values (${f})`;
      console.log("Migração aplicada:", f);
    }
  });
  console.log("Banco em dia.");
} catch (e) {
  console.error("Falha na migração:", e.code ?? "", e.message);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
