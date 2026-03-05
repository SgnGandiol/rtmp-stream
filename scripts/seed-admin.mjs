/**
 * Seeder : compte administrateur par défaut
 * ─────────────────────────────────────────
 * Crée ou met à jour un utilisateur admin avec les identifiants :
 *   login    : admin
 *   password : admin
 *
 * Usage :
 *   pnpm seed:admin
 *
 * Le mot de passe est haché avec bcrypt (10 rounds) avant stockage.
 * Si l'utilisateur existe déjà, son mot de passe et son rôle sont mis à jour.
 */

import bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { config } from "dotenv";

config(); // charge .env si présent

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("❌  DATABASE_URL n'est pas défini.");
  process.exit(1);
}

const ADMIN_LOGIN = "admin";
const ADMIN_PASSWORD = "admin";
const ADMIN_EMAIL = "admin@rtmp-manager.local";
const ADMIN_OPEN_ID = "local-admin";
const ADMIN_NAME = "Administrateur";

async function seed() {
  console.log("🌱  Démarrage du seeder admin...");

  const connection = await mysql.createConnection(DATABASE_URL);

  try {
    // Hacher le mot de passe
    const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
    console.log("🔒  Mot de passe haché avec bcrypt (10 rounds)");

    // Vérifier si l'utilisateur admin existe déjà
    const [existing] = await connection.execute(
      "SELECT id, openId, role FROM users WHERE openId = ? OR email = ? LIMIT 1",
      [ADMIN_OPEN_ID, ADMIN_EMAIL]
    );

    if (existing.length > 0) {
      // Mettre à jour le mot de passe et le rôle
      await connection.execute(
        "UPDATE users SET password = ?, role = 'admin', name = ?, loginMethod = 'local', updatedAt = NOW() WHERE openId = ? OR email = ?",
        [hash, ADMIN_NAME, ADMIN_OPEN_ID, ADMIN_EMAIL]
      );
      console.log(`✅  Compte admin mis à jour (id: ${existing[0].id})`);
    } else {
      // Créer le compte admin
      const [result] = await connection.execute(
        `INSERT INTO users (openId, name, email, loginMethod, password, role, createdAt, updatedAt, lastSignedIn)
         VALUES (?, ?, ?, 'local', ?, 'admin', NOW(), NOW(), NOW())`,
        [ADMIN_OPEN_ID, ADMIN_NAME, ADMIN_EMAIL, hash]
      );
      console.log(`✅  Compte admin créé (id: ${result.insertId})`);
    }

    console.log("");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("  Identifiants de connexion :");
    console.log(`  Login    : ${ADMIN_LOGIN}`);
    console.log(`  Password : ${ADMIN_PASSWORD}`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("");
    console.log("⚠️   Changez ce mot de passe en production !");
  } finally {
    await connection.end();
  }
}

seed().catch((err) => {
  console.error("❌  Erreur lors du seeding :", err.message);
  process.exit(1);
});
