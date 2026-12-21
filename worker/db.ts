import { Client } from "pg";

export type DatabaseEnv = Env & {
  HYPERDRIVE?: Hyperdrive;
  DATABASE_URL?: string;
};

export type Queryable = {
  query: Client["query"];
};

function connectionString(env: DatabaseEnv): string | undefined {
  const hyperdrive = env.HYPERDRIVE?.connectionString;
  if (hyperdrive) return hyperdrive;
  if (env.DATABASE_URL) return env.DATABASE_URL;
  return undefined;
}

export function isDatabaseConfigured(env: DatabaseEnv): boolean {
  return Boolean(connectionString(env));
}

export async function withDatabase<T>(
  env: DatabaseEnv,
  fn: (client: Queryable) => Promise<T>,
): Promise<{ ok: true; data: T } | { ok: false; error?: string }> {
  const conn = connectionString(env);
  if (!conn) {
    return { ok: false };
  }

  const client = new Client({
    connectionString: conn,
    connectionTimeoutMillis: 4000,
  });

  try {
    await client.connect();
    const data = await fn(client);
    return { ok: true, data };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(
      JSON.stringify({ message: "database query failed", error: message }),
    );
    return { ok: false, error: message };
  } finally {
    try {
      await client.end();
    } catch {
      // Ignore close errors after a failed connection.
    }
  }
}
