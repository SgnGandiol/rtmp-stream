# RTMP Stream Manager - TODO

## Base de données
- [x] Table `streams` : id, name, description, stream_key (unique), status (active/inactive), created_at, updated_at
- [x] Table `stream_history` : id, stream_id, event_type, metadata, created_at
- [x] Extension rôles utilisateurs : admin, moderator, user (enum mis à jour)

## Backend tRPC (server/routers/)
- [x] Procédure `streams.list` : liste tous les flux avec URL RTMP générée
- [x] Procédure `streams.getById` : détails d'un flux par ID
- [x] Procédure `streams.create` : créer un flux, auto-générer stream_key unique, status=active par défaut
- [x] Procédure `streams.update` : modifier name, description, status
- [x] Procédure `streams.delete` : supprimer un flux
- [x] Procédure `streams.toggleStatus` : activer/désactiver un flux
- [x] Procédure `streams.exportCsv` : exporter la liste en CSV
- [x] Procédure `streams.getAllHistory` : historique global de tous les flux
- [x] Contrôle d'accès par rôle (admin/moderator/user)
- [x] Génération URL RTMP : rtmp://172.25.57.135/live/{stream_key}

## Frontend
- [x] Thème dark professionnel (palette bleue/grise, design admin)
- [x] Layout DashboardLayout avec sidebar navigation
- [x] Page Login avec redirection OAuth
- [x] Page Dashboard : tableau listant tous les flux (name, stream_key, status, URL RTMP)
- [x] Indicateurs visuels statut live (badge vert/rouge actif/inactif)
- [x] Filtrage des flux par statut (tous / actifs / inactifs)
- [x] Modal création de flux (name + description)
- [x] Modal édition de flux (name, description, status)
- [x] Boutons : modifier / supprimer / activer / désactiver
- [x] Fonction copier URL RTMP dans le presse-papier
- [x] Export CSV depuis le frontend
- [x] Page/section Historique des publications avec time- [x] Système de notifications toast (succès/erreur) pour toutes les actions- [x] Interface responsive mobile et desktop# Tests
- [x] Tests Vitest pour les procédures streams CRUD
- [x] Tests pour la génération de stream_key unique
- [x] Tests pour le contrôle d'accès par rôle

## Gestion des utilisateurs (admin)
- [x] Helper DB `getAllUsers` : liste tous les utilisateurs
- [x] Helper DB `updateUserRole` : modifier le rôle d'un utilisateur
- [x] Helper DB `deleteUser` : supprimer un utilisateur
- [x] Procédure tRPC `users.list` : liste tous les utilisateurs (admin only)
- [x] Procédure tRPC `users.updateRole` : changer le rôle d'un utilisateur (admin only)
- [x] Procédure tRPC `users.delete` : supprimer un utilisateur (admin only)
- [x] Page `/users` : tableau des utilisateurs avec nom, email, rôle, date d'inscription
- [x] Sélecteur de rôle inline (admin/moderator/user) avec confirmation
- [x] Bouton suppression utilisateur avec modal de confirmation
- [x] Protection de route : accessible uniquement aux admins
- [x] Lien de navigation "Utilisateurs" dans le header du dashboard
- [x] Badge de rôle coloré (admin=rouge, moderator=orange, user=gris)
- [x] Protection : l'admin ne peut pas modifier/supprimer son propre compte
- [x] Tests Vitest pour les procédures users (list, updateRole, delete, contrôle d'accès)

## Système d'invitation par email
- [ ] Table `invitations` : id, email, role, token (unique), status (pending/accepted/revoked/expired), invited_by, expires_at, accepted_at, created_at
- [ ] Migration SQL de la table invitations
- [ ] Helper DB : createInvitation, getInvitationByToken, listInvitations, updateInvitationStatus, revokeInvitation
- [ ] Procédure tRPC `invitations.create` : créer une invitation, générer token sécurisé, envoyer email (admin only)
- [ ] Procédure tRPC `invitations.list` : lister toutes les invitations avec statut (admin only)
- [ ] Procédure tRPC `invitations.revoke` : révoquer une invitation (admin only)
- [ ] Procédure tRPC `invitations.getByToken` : récupérer une invitation par token (public)
- [ ] Procédure tRPC `invitations.accept` : marquer une invitation comme acceptée après connexion OAuth (public)
- [ ] Envoi d'email via API Manus (notification ou email service)
- [ ] Page `/invite/[token]` : page d'accueil pour les invités avec détails de l'invitation et bouton de connexion
- [ ] Section "Invitations" dans la page UsersAdmin avec formulaire (email + rôle) et tableau des invitations
- [ ] Badges de statut : pending (jaune), accepted (vert), revoked (rouge), expired (gris)
- [ ] Bouton copier le lien d'invitation
- [ ] Bouton révoquer une invitation
- [ ] Expiration automatique des invitations (48h)
- [ ] Attribution automatique du rôle lors de la première connexion via lien d'invitation
- [ ] Tests Vitest pour les procédures invitations

## Seeder compte admin local
- [x] Ajout champ `password` (varchar, nullable) dans la table users
- [x] Migration SQL pour le champ password
- [x] Script seeder `scripts/seed-admin.mjs` : insère admin (login=admin, password=admin hashé bcrypt)
- [x] Commande pnpm `seed:admin` dans package.json
- [x] Procédure tRPC `auth.loginLocal` : authentification par login+password (bcrypt compare)
- [x] Génération de session cookie JWT après login local
- [x] Page Login mise à jour : onglet "Connexion locale" avec formulaire login/password
- [x] Affichage conditionnel : OAuth + formulaire local côte à côte
- [x] Tests Vitest pour auth.loginLocal (succès, mauvais mot de passe, utilisateur inexistant)
