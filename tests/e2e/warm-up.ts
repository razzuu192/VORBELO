/**
 * The embedded test database creates itself on first use, which takes several
 * seconds and is not what the tests measure. Production uses a running PostgreSQL.
 */
export default async function warmUp() {
  await Promise.all([3200, 3201].map(async (port) => {
    const ask = async () => {
      const start = Date.now();
      const res = await fetch(`http://localhost:${port}/api/cron/purge`, { headers: { authorization: "Bearer e2e-cron" } });
      if (!res.ok) throw new Error(`Test server ${port} answered ${res.status}`);
      return Date.now() - start;
    };
    console.log(`Database on ${port}: first use ${await ask()} ms, then ${await ask()} ms`);
  }));
}
