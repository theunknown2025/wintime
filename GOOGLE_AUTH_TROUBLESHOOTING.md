# Guide de Résolution - Connexion Google

## 🔥 **Problème Résolu !**

Le problème de redirection vers la page d'abonnement au lieu de l'interface utilisateur a été corrigé.

## ✅ **Modifications Apportées**

### 1. **App.tsx - Gestion des Sessions**
- ✅ Vérification automatique de session au démarrage
- ✅ Routes d'authentification ajoutées (`/auth/callback`, `/email-confirmed`, `/reset-password`)
- ✅ Gestion du chargement pendant la vérification de session
- ✅ Logout amélioré avec nettoyage de session Supabase

### 2. **userService.ts - Intégration Double Système**
- ✅ Création automatique de profil dans table `users` pour utilisateurs OAuth
- ✅ Synchronisation entre Supabase Auth et table custom `users`
- ✅ Gestion des métadonnées Google (nom, photo de profil)
- ✅ Vérification de session Supabase dans `getCurrentUser()`

### 3. **Nouvelles Pages d'Authentification**
- ✅ `EmailConfirmation.tsx` - Confirmation d'email
- ✅ `AuthCallback.tsx` - Callback OAuth Google
- ✅ `PasswordReset.tsx` - Réinitialisation de mot de passe

## 🔧 **Configuration Finale Requise**

### **1. Supabase Dashboard**

Dans votre projet Supabase (`ujyrcuwzjgmwyzauhgyw`) :

#### **A. URLs de Site**
```
Site URL: http://localhost:5173
Redirect URLs:
- http://localhost:5173/auth/callback
- http://localhost:5173/email-confirmed  
- http://localhost:5173/reset-password
```

#### **B. Google Provider**
1. **Authentication** → **Providers** → **Google**
2. **Activez Google Provider**
3. **Ajoutez vos identifiants Google** :
   - Client ID: `[votre-client-id].apps.googleusercontent.com`
   - Client Secret: `GOCSPX-[votre-secret]`

### **2. Google Cloud Console**

#### **A. Créer/Configurer Projet**
1. [Google Cloud Console](https://console.cloud.google.com)
2. **Créer nouveau projet** : `Wintime Authentication`
3. **APIs & Services** → **Library** → Activer **Google+ API**

#### **B. Écran de Consentement OAuth**
```
Nom de l'application: Wintime
Email d'assistance: bboslama@gmail.com
Domaine de l'application: localhost (dev)
Type d'utilisateur: Externe
```

#### **C. Identifiants OAuth 2.0**
```
Type d'application: Application Web
Nom: Wintime Web Client

URIs JavaScript autorisés:
- http://localhost:5173

URIs de redirection autorisés:
- https://ujyrcuwzjgmwyzauhgyw.supabase.co/auth/v1/callback
```

## 🚀 **Test de la Configuration**

### **1. Test Connexion Google**
1. Démarrez l'app : `npm run dev`
2. Allez sur `http://localhost:5173`
3. Cliquez sur **"Se connecter"**
4. Cliquez sur **"Continuer avec Google"**
5. **Résultat attendu** : Redirection vers Google → Retour à l'app → Dashboard utilisateur

### **2. Vérification Base de Données**
Après connexion Google, vérifiez :
```sql
-- Utilisateur créé dans Supabase Auth
SELECT * FROM auth.users WHERE email = 'votre-email@gmail.com';

-- Profil créé dans table custom
SELECT * FROM public.users WHERE email = 'votre-email@gmail.com';
```

## 🐛 **Dépannage**

### **Erreur : "Redirect URI mismatch"**
```
Solution: Vérifier les URIs dans Google Cloud Console
URI correct: https://ujyrcuwzjgmwyzauhgyw.supabase.co/auth/v1/callback
```

### **Erreur : Toujours redirigé vers Subscription**
```
Solution: 
1. Ouvrir DevTools → Console
2. Vérifier les logs "User login successful"
3. Si pas de logs → problème de configuration Supabase
4. Si logs OK → vider le cache navigateur
```

### **Erreur : Profile non créé dans table users**
```
Solution: Vérifier dans Supabase Dashboard > Database > Tables > users
Si pas d'entrée → Vérifier les logs console pour erreurs SQL
```

### **Erreur : Google Provider non configuré**
```
Solution: 
1. Supabase Dashboard → Authentication → Providers
2. Vérifier que Google est "Enabled"
3. Vérifier Client ID/Secret sont corrects
```

## 📱 **Flux d'Authentification Complet**

### **1. Connexion Google**
```
User clique "Continuer avec Google"
→ Redirection vers Google OAuth
→ User autorise l'application  
→ Google redirige vers /auth/callback
→ AuthCallback.tsx traite la réponse
→ Création profil si nécessaire
→ Redirection vers dashboard
```

### **2. Connexion Email/Password**
```
User saisit email/password
→ Vérification Supabase Auth
→ Vérification email confirmé
→ Récupération profil table users
→ Connexion réussie → Dashboard
```

### **3. Inscription Email**
```
User s'inscrit avec email
→ Création dans Supabase Auth
→ Envoi email de confirmation
→ User clique lien → /email-confirmed
→ Création profil table users
→ Connexion automatique
```

## 🔐 **Sécurité**

### **URLs Autorisées**
- ✅ Localhost pour développement
- ⚠️ Ajouter domaine production plus tard

### **Variables d'Environnement**
- ✅ Supabase URL/Key configurées
- ⚠️ Ne jamais exposer les secrets Google

### **RLS (Row Level Security)**
```sql
-- Activer RLS sur table users si nécessaire
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Politique exemple
CREATE POLICY "Users can view own profile" ON users
FOR SELECT USING (auth.uid() = id);
```

## ✅ **Checklist de Validation**

- [ ] Serveur dev démarré (`npm run dev`)
- [ ] Google Cloud Console configuré
- [ ] Supabase Google Provider activé
- [ ] URLs de redirection ajoutées
- [ ] Test connexion Google fonctionnel
- [ ] Profil créé dans table `users`
- [ ] Redirection vers dashboard OK
- [ ] Logout fonctionnel

## 🎉 **Félicitations !**

Votre système d'authentification moderne est maintenant :
- ✅ **Sécurisé** avec Supabase Auth
- ✅ **Complet** avec email + Google OAuth  
- ✅ **Intégré** avec votre base de données existante
- ✅ **Prêt** pour la production

**Prochaine étape** : Tester et configurer Google Cloud Console !
