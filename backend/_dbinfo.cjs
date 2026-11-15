// 临时脚本：打印当前 MySQL 的版本、数据目录、库与表信息（只读）
require('dotenv').config();
const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'club_management',
    charset: 'utf8mb4',
  });

  const q = async (sql) => {
    const [rows] = await conn.query(sql);
    return rows;
  };

  const v = await q("SHOW VARIABLES WHERE Variable_name IN ('version','version_comment','datadir','port','character_set_server')");
  for (const r of v) console.log(`${r.Variable_name} = ${r.Value}`);

  const dbs = await q('SHOW DATABASES');
  console.log('\n[database]');
  dbs.map((d) => Object.values(d)[0]).forEach((n) => console.log('  - ' + n));

  const tables = await q('SHOW TABLE STATUS');
  console.log('\n[table] ' + (process.env.DB_NAME || 'club_management'));
  for (const t of tables) {
    console.log(`  ${t.Name.padEnd(24)} rows=${String(t.Rows).padStart(5)}  ${t.Engine}  ${t.Collation}`);
  }

  await conn.end();
})().catch((e) => {
  console.error('ERR:', e.code, e.message);
  process.exit(1);
});
