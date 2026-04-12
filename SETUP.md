# Guía de Configuración — Fededomino

## 1. Firebase Console (5 minutos)

### 1a. Habilitar Firebase Auth
1. Ve a https://console.firebase.google.com/project/fededomino
2. Sidebar → **Authentication** → Comenzar
3. Pestaña **Sign-in method** → Habilitar:
   - **Correo/contraseña** ✓
   - **Google** ✓ (opcional)

### 1b. Crear Firestore
1. Sidebar → **Firestore Database** → Crear base de datos
2. Seleccionar modo **Producción**
3. Región: **nam5 (us-central)** (gratuita)
4. Ir a **Reglas** y pegar:
```
rules_version = '2';
service cloud.firestore.beta {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth.uid == userId;
    }
    match /games/{gameId} {
      allow read: if request.auth != null;
      allow write: if false; // Solo el servidor escribe
    }
    match /chat_global/{msgId} {
      allow read: if request.auth != null;
      allow write: if false;
    }
  }
}
```

### 1c. Obtener credenciales del cliente
1. Sidebar → **Configuración del proyecto** (ícono engranaje)
2. Sección **Tus apps** → **Agregar app** → Web (</>) → Nombre: "fededomino-web"
3. Copiar el objeto `firebaseConfig` → pegar en `packages/client/.env.local`

### 1d. Obtener Service Account (para el servidor)
1. Configuración del proyecto → **Cuentas de servicio**
2. **Generar nueva clave privada** → descarga el `.json`
3. Convertir el JSON a una sola línea:
   ```bash
   cat serviceAccountKey.json | tr -d '\n'
   ```
4. Pegar el resultado en `packages/server/.env` como `FIREBASE_SERVICE_ACCOUNT=...`

---

## 2. Instalar dependencias

```bash
cd "C:\Users\jmanu\OneDrive - Instituto Nacional de Administración Publica (INAP)\Escritorio\Fededomino"

# Instalar todo el monorepo
npm install
```

---

## 3. Configurar variables de entorno

```bash
# Servidor
cp packages/server/.env.example packages/server/.env
# Editar packages/server/.env con tus valores de Firebase

# Cliente
cp packages/client/.env.example packages/client/.env.local
# Editar packages/client/.env.local con tus valores de Firebase
```

---

## 4. Desarrollo local

```bash
# Terminal 1 — Servidor
cd packages/server
npx tsx watch src/server.ts

# Terminal 2 — Cliente
cd packages/client
npm run dev
```

Abrir: http://localhost:5173

---

## 5. Deploy en VPS (167.88.36.13)

```bash
# En el VPS via SSH
ssh root@167.88.36.13

# Clonar repo
git clone https://github.com/johantbueno/fededomino.git
cd fededomino

# Crear .env con tus variables
nano packages/server/.env

# Construir y arrancar con Docker
docker compose up -d --build

# Ver logs
docker compose logs -f server
```

El frontend se despliega en **Firebase Hosting** (gratis):
```bash
# En tu PC
npm install -g firebase-tools
firebase login
firebase init hosting  # selecciona packages/client/dist como public dir
cd packages/client && npm run build
firebase deploy --only hosting
```

---

## Estructura de archivos creada

```
Fededomino/
├── packages/
│   ├── shared/src/index.ts        # Tipos TypeScript compartidos
│   ├── server/
│   │   ├── src/
│   │   │   ├── server.ts          # Entrada principal (Express + Socket.io)
│   │   │   ├── game/
│   │   │   │   └── DominoEngine.ts # Motor del juego (anti-trampa)
│   │   │   ├── middleware/
│   │   │   │   ├── firebase.ts    # Firebase Admin SDK
│   │   │   │   └── socketAuth.ts  # Verifica token Firebase en Socket.io
│   │   │   ├── routes/
│   │   │   │   ├── auth.ts        # POST /api/auth/profile
│   │   │   │   ├── tables.ts      # GET /api/tables
│   │   │   │   └── stats.ts       # GET /api/stats/individual
│   │   │   └── socket/
│   │   │       ├── tableStore.ts  # Estado en memoria de las mesas
│   │   │       ├── lobbyHandlers.ts # Crear/unirse a mesas
│   │   │       ├── gameHandlers.ts  # Lógica de partida
│   │   │       └── chatHandlers.ts  # Chat
│   │   └── prisma/schema.prisma   # (referencia, no se usa con Firebase)
│   └── client/src/
│       ├── services/
│       │   ├── firebase.ts        # Init Firebase SDK
│       │   └── socket.ts          # Singleton Socket.io
│       └── stores/
│           ├── authStore.ts       # Login/logout con Firebase Auth
│           └── lobbyStore.ts      # Estado del lobby
├── docker-compose.yml
├── Dockerfile.server
└── .gitignore
```

## Próximo paso iterativo

Una vez que el servidor arranque sin errores, construir:
1. **Página de Login** (React) usando `useAuthStore`
2. **Lobby** con lista de mesas y chat global
3. **Mesa de juego** con el tablero visual
