import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";

const derivar = (senha: string, sal: Buffer) =>
  new Promise<Buffer>((ok, erro) =>
    scrypt(senha.normalize("NFKC"), sal, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? erro(e) : ok(k))));

export async function criarHash(senha: string): Promise<string> {
  const sal = randomBytes(16);
  return `${sal.toString("hex")}:${(await derivar(senha, sal)).toString("hex")}`;
}
export async function conferirSenha(senha: string, hash: string): Promise<boolean> {
  const [sal = "", esperado = ""] = hash.split(":");
  const a = await derivar(senha, Buffer.from(sal, "hex"));
  const b = Buffer.from(esperado, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
export const sha256 = (t: string) => createHash("sha256").update(t).digest("hex");
export function iguais(a: string, b: string): boolean {
  return timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)));
}
