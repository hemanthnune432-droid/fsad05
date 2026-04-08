import pg from 'pg';

async function test() {
  const { Pool } = pg;
  const config = {
    user: 'postgres.pdctmvsgrjieosrukrmh',
    password: '8247603949@siri',
    host: 'aws-1-ap-southeast-1.pooler.supabase.com',
    port: 5432,
    database: 'postgres',
    ssl: {
      rejectUnauthorized: false
    }
  };
  
  console.log("Testing connection with config object...");
  const pool = new Pool(config);
  try {
    const res = await pool.query('SELECT NOW()');
    console.log("Connection successful! Server time:", res.rows[0].now);
    process.exit(0);
  } catch (err) {
    if (err instanceof Error) {
      console.error("Connection failed:", err.message);
    } else {
      console.error("Connection failed with unknown error.");
    }
    process.exit(1);
  } finally {
    await pool.end();
  }
}

test();
