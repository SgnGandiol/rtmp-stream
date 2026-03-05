import mysql from 'mysql2/promise';

(async () => {
  try {
    const conn = await mysql.createConnection({
      host: 'localhost',
      user: 'rtmp_user',
      password: 'MySecurePassword123',
      database: 'rtmp_manager'
    });
    
    // Drop all tables
    await conn.query('SET FOREIGN_KEY_CHECKS=0');
    const [tables] = await conn.query('SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=?', ['rtmp_manager']);
    for (const table of tables) {
      await conn.query(`DROP TABLE IF EXISTS \`${table.TABLE_NAME}\``);
      console.log(`✅ Dropped table: ${table.TABLE_NAME}`);
    }
    await conn.query('SET FOREIGN_KEY_CHECKS=1');
    
    console.log('✅ Toutes les tables supprimées');
    conn.end();
  } catch(err) {
    console.error('❌ Erreur:', err.message);
    process.exit(1);
  }
})();
