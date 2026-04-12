// ============================================================
// firebase.ts — Inicialización de Firebase Admin SDK
// Se usa en el servidor para verificar tokens de Firebase Auth
// y para leer/escribir en Firestore (historial, stats)
// ============================================================
import admin from 'firebase-admin'

let auth: admin.auth.Auth | null = null
let db: admin.firestore.Firestore | null = null

try {
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
    ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
    : undefined

  // Validar que la credencial tenga los campos requeridos
  const hasValidCredential = serviceAccount &&
    serviceAccount.private_key &&
    serviceAccount.project_id &&
    serviceAccount.client_email

  if (!admin.apps.length) {
    admin.initializeApp({
      credential: hasValidCredential
        ? admin.credential.cert(serviceAccount)
        : admin.credential.applicationDefault(),
      projectId: process.env.FIREBASE_PROJECT_ID,
    })

    auth = admin.auth()
    db = admin.firestore()

    console.log('[Firebase] ✅ Admin SDK inicializado correctamente')
  }
} catch (error) {
  console.error('[Firebase] ⚠️ Error inicializando Firebase Admin SDK:', error)
  console.log('[Firebase] 📝 El servidor continuará sin credenciales válidas')
  console.log('[Firebase] 💡 Para usar funciones avanzadas, proporciona FIREBASE_SERVICE_ACCOUNT válida')
}

export { auth, db }
export const isFirebaseReady = () => auth !== null && db !== null

// Colecciones de Firestore
export const COLLECTIONS = {
  USERS: 'users',           // perfiles + estadísticas
  GAMES: 'games',           // historial de partidas terminadas
  CHAT_GLOBAL: 'chat_global', // mensajes del chat global (últimos 100)
} as const
