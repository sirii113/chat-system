const { Client } = require('pg');

const client = new Client({
  host: 'localhost',
  port: 5433,
  user: 'postgres',
  password: 'ab1cd2ef',
  database: 'postgres',
});

async function test() {
  try {
    await client.connect();

    const result = await client.query(
      'SELECT current_database(), inet_server_addr(), inet_server_port();'
    );

    console.log('✅ Connected');
    console.log(result.rows);

    await client.end();
  } catch (err) {
    console.error('❌ Connection failed');
    console.error(err);
  }
}

test();