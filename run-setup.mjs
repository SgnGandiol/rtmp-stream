import fs from 'fs';
import mysql from 'mysql2/promise';

(async () => {
  try {
    // Connexion MySQL (sans prepared statements pour CREATE/ALTER)
    const conn = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '', // Modifiez si vous avez un mot de passe root
      multipleStatements: true
    });
    console.log('✅ Connecté à MySQL');
    
    // Lire et exécuter le script SQL
    const sql = fs.readFileSync('./setup.sql', 'utf8');
    
    // Exécuter tout d'un coup avec multipleStatements
    await conn.query(sql);
    
    console.log('✅ Base de données et tables créées');
    console.log('');
    console.log('📋 Identifiants MySQL:');
    console.log('   Utilisateur: rtmp_user');
    console.log('   Mot de passe: MySecurePassword123');
    console.log('   Base de données: rtmp_manager');
    
    conn.end();
  } catch(err) {
    console.error('❌ Erreur:', err.message);
    process.exit(1);
  }
})();
