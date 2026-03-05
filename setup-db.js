const mysql = require('mysql2/promise');

(async () => {
  try {
    const conn = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '' // Modifiez si vous avez un mot de passe root
    });
    console.log('✅ MySQL connecté');
    
    // Créer la DB et l'utilisateur
    await conn.execute('CREATE DATABASE IF NOT EXISTS rtmp_manager CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
    console.log('✅ Base de données créée');
    
    await conn.execute("DROP USER IF EXISTS 'rtmp_user'@'localhost'");
    await conn.execute("CREATE USER 'rtmp_user'@'localhost' IDENTIFIED BY 'MySecurePassword123'");
    await conn.execute("GRANT ALL PRIVILEGES ON rtmp_manager.* TO 'rtmp_user'@'localhost'");
    await conn.execute('FLUSH PRIVILEGES');
    
    console.log('✅ Utilisateur créé: rtmp_user');
    console.log('✅ Mot de passe: MySecurePassword123');
    
    conn.end();
  } catch(err) {
    console.error('❌ Erreur:', err.message);
    process.exit(1);
  }
})();
