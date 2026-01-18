# Configuration d'Authentification - Wintime

Ce document explique comment configurer le nouveau système d'authentification avec **vérification email**, **validation de mot de passe forte**, et **connexion Google**.

## 🚀 Fonctionnalités Implémentées

### ✅ 1. Vérification Email
- Envoi automatique d'email de confirmation lors de l'inscription
- Interface de confirmation avec gestion des erreurs
- Renvoi d'email de confirmation si nécessaire
- Blocage de la connexion jusqu'à confirmation

### ✅ 2. Validation de Mot de Passe
- Exigences de sécurité strictes (8+ caractères, majuscule, minuscule, chiffre, caractère spécial)
- Indicateur visuel de force du mot de passe en temps réel
- Affichage des exigences avec validation visuelle
- Score de sécurité de 0 à 5

### ✅ 3. Connexion Google OAuth
- Bouton Google intégré dans le formulaire de connexion
- Gestion automatique des profils utilisateur
- Redirection sécurisée après authentification
- Support des avatars Google

## 🔧 Configuration Requise

### 1. Variables d'Environnement Supabase

Créez un fichier `.env.local` avec :

```env
VITE_SUPABASE_URL=votre_url_supabase
VITE_SUPABASE_ANON_KEY=votre_cle_anonyme_supabase
```

### 2. Configuration Supabase Dashboard

#### A. Activation de l'Auth Email
1. Aller dans **Authentication > Settings**
2. Activer **Enable email confirmations**
3. Configurer **Site URL**: `http://localhost:5173` (dev) ou votre domaine (prod)
4. Ajouter les **Redirect URLs**:
   - `http://localhost:5173/email-confirmed`
   - `http://localhost:5173/auth/callback`
   - `http://localhost:5173/reset-password`

#### B. Configuration Google OAuth
1. Aller dans **Authentication > Providers**
2. Activer **Google**
3. Ajouter votre **Client ID** et **Client Secret** Google
4. Configurer les URLs de redirection autorisées

#### C. Templates d'Email
Personnaliser les templates dans **Authentication > Email Templates** :

**Confirm signup** :
```html
<h2>Confirmez votre email</h2>
<p>Cliquez sur le lien ci-dessous pour confirmer votre compte :</p>
<p><a href="{{ .SiteURL }}/email-confirmed?token={{ .Token }}&type=signup">Confirmer mon email</a></p>
```

**Reset password** :
```html
<h2>Réinitialisation de mot de passe</h2>
<p>Cliquez sur le lien ci-dessous pour réinitialiser votre mot de passe :</p>
<p><a href="{{ .SiteURL }}/reset-password?token={{ .Token }}&type=recovery">Réinitialiser</a></p>
```

### 3. Configuration Google Cloud Console

1. Créer un projet dans [Google Cloud Console](https://console.cloud.google.com/)
2. Activer **Google+ API**
3. Créer des identifiants **OAuth 2.0**
4. Ajouter les **URIs de redirection autorisés** :
   - `https://votre-projet.supabase.co/auth/v1/callback`

## 🎯 Utilisation des Composants

### LoginForm Mis à Jour

```tsx
import LoginForm from './components/LoginForm';

<LoginForm 
  onBackToSignup={() => setShowSignup(true)}
  onLoginSuccess={(user) => {
    // Gérer la connexion réussie
    console.log('Utilisateur connecté:', user);
  }}
/>
```

### PasswordInput avec Validation

```tsx
import PasswordInput from './components/PasswordInput';

<PasswordInput
  id="password"
  name="password"
  label="Mot de passe"
  value={password}
  onChange={handleChange}
  showStrength={true}        // Affiche la barre de force
  showRequirements={true}    // Affiche la liste des exigences
  required
/>
```

### Pages de Gestion d'Auth

Ajouter ces routes dans votre router :

```tsx
// Routes à ajouter
<Route path="/email-confirmed" element={<EmailConfirmation />} />
<Route path="/auth/callback" element={<AuthCallback onLoginSuccess={handleLogin} />} />
<Route path="/reset-password" element={<PasswordReset />} />
```

## 🔐 Utilisation du Service Utilisateur

### Inscription avec Email
```tsx
const response = await userService.register(userData, password);

if (response.needsEmailConfirmation) {
  // Afficher message de confirmation email
} else if (response.user) {
  // Utilisateur créé et connecté
} else if (response.error) {
  // Gérer l'erreur
}
```

### Connexion Standard
```tsx
const response = await userService.login(email, password);

if (response.needsEmailConfirmation) {
  // Email non confirmé
} else if (response.user) {
  // Connexion réussie
} else {
  // Erreur de connexion
}
```

### Connexion Google
```tsx
// Déclenche la redirection OAuth
await userService.loginWithGoogle();
```

### Réinitialisation de Mot de Passe
```tsx
await userService.resetPassword(email);
// Email de réinitialisation envoyé
```

### Obtenir l'Utilisateur Actuel
```tsx
const currentUser = await userService.getCurrentUser();
if (currentUser) {
  // Utilisateur connecté
}
```

## 📱 Interface Utilisateur

### Caractéristiques de l'UI

1. **Design Moderne** : Interface cohérente avec Tailwind CSS
2. **Feedback Visuel** : Indicateurs de progression et états de chargement
3. **Gestion d'Erreurs** : Messages d'erreur clairs et contextuels
4. **Responsive** : Fonctionne sur tous les appareils
5. **Accessibilité** : Support des lecteurs d'écran et navigation clavier

### États de l'Interface

- **Loading** : Spinners et animations de chargement
- **Success** : Confirmations visuelles avec icônes
- **Error** : Messages d'erreur avec possibilité de réessayer
- **Form Validation** : Validation en temps réel avec feedback

## 🛡️ Sécurité

### Mesures Implémentées

1. **Validation Côté Client et Serveur** : Double validation des données
2. **Tokens Sécurisés** : Utilisation des tokens JWT de Supabase
3. **HTTPS Obligatoire** : Toutes les communications chiffrées
4. **Validation Email** : Prévention des comptes factices
5. **Mots de Passe Forts** : Politique de sécurité stricte

### Politique de Mot de Passe

- Minimum 8 caractères
- Au moins 1 majuscule (A-Z)
- Au moins 1 minuscule (a-z)
- Au moins 1 chiffre (0-9)
- Au moins 1 caractère spécial (!@#$%^&*...)

## 🚦 Tests et Déploiement

### Tests Locaux

1. Démarrer le serveur de développement : `npm run dev`
2. Tester l'inscription avec un vrai email
3. Vérifier la réception de l'email de confirmation
4. Tester la connexion Google
5. Tester la réinitialisation de mot de passe

### Déploiement

1. Mettre à jour les variables d'environnement de production
2. Configurer les URLs de redirection Supabase pour le domaine de production
3. Mettre à jour les URLs autorisées dans Google Cloud Console
4. Déployer l'application

## 📞 Support

En cas de problèmes :

1. Vérifier les logs Supabase dans le dashboard
2. Contrôler la configuration des variables d'environnement
3. S'assurer que tous les services tiers (Google) sont correctement configurés
4. Vérifier les URLs de redirection

---

## 📋 Checklist de Déploiement

- [ ] Variables d'environnement configurées
- [ ] Supabase Auth configuré (email + Google)
- [ ] Templates d'email personnalisés
- [ ] Google Cloud Console configuré
- [ ] Routes ajoutées au router
- [ ] Tests effectués en local
- [ ] URLs de production mises à jour
- [ ] Documentation équipe mise à jour

**Système d'authentification moderne maintenant prêt ! 🎉**
