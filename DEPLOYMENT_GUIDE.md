# FEDEDOMINO Production Deployment Guide

## Contexto

Tu aplicación FEDEDOMINO se despliega en un VPS que **ya tiene un proxy reverso (Nginx) en los puertos 80/443**. Por lo tanto, tu app NO debe usar esos puertos directamente. En su lugar, corre en puertos internos (5173 para frontend, 4000 para backend) y se expone a través del proxy.

## Arquitectura

```
User Browser (HTTPS)
    ↓
Nginx Reverse Proxy (puerto 80/443)
    ↓
Docker Network (fededomino-network)
    ├─ Frontend (puerto 5173 interno)
    └─ Backend (puerto 4000 interno)
        └─ Firebase (autenticación)
```

## Cambios Realizados

### 1. `docker-compose.yml` (Actualizado)

**Antes:**
```yaml
ports:
  - "80:5173"  # ❌ Conflicto con Nginx en puerto 80
```

**Ahora:**
```yaml
ports:
  - "5173:5173"  # ✅ Puerto interno, accesible localmente
networks:
  - fededomino-network  # ✅ Red Docker compartida
```

**Mejoras:**
- Eliminado mapeo del puerto 80 (lo maneja el proxy)
- Agregada red Docker `fededomino-network` para comunicación interna
- Variables de entorno pasadas correctamente al build

### 2. `Dockerfile.client` (Actualizado)

**Antes:**
Las variables de entorno de Vite NO se pasaban durante el build, resultando en valores por defecto.

**Ahora:**
```dockerfile
ARG VITE_SERVER_URL=https://fededomino.fededodo.org
ENV VITE_SERVER_URL=${VITE_SERVER_URL}
```

**Por qué:** Vite necesita estas variables durante el build time, no runtime.

### 3. `.env` (Nuevo)

Archivo centralizado con todas las variables de entorno para docker-compose:
- Firebase credentials (cliente y servidor)
- URLs de servidor y cliente
- Configuración Node.js

Docker Compose lee automáticamente este archivo antes de ejecutar.

### 4. Comunicación Cliente-Servidor

**Frontend construye con:**
```
VITE_SERVER_URL=https://fededomino.fededodo.org
```

**Backend escucha con:**
```
CLIENT_URL=https://fededomino.fededodo.org
CORS habilitado para este origen
```

Cuando el usuario accede a `https://fededomino.fededodo.org`, Nginx:
- Sirve el frontend (→ localhost:5173)
- Rutea `/api` → localhost:4000/api
- Rutea `/socket.io` → localhost:4000/socket.io

## Instrucciones de Despliegue

### Opción 1: Script Automático

```bash
cd /path/to/Fededomino
chmod +x DEPLOY_PRODUCTION.sh
./DEPLOY_PRODUCTION.sh
```

El script:
1. Verifica que exista `.env`
2. Crea directorios en el VPS
3. Sube archivos vía SCP
4. Ejecuta `docker compose up -d --build`

### Opción 2: Manual

```bash
# 1. Conectar al VPS
ssh root@167.88.36.13

# 2. Crear directorio
mkdir -p /app/fededomino && cd /app/fededomino

# 3. Copiar archivos desde tu máquina (en otra terminal)
scp -r packages/ package*.json Dockerfile* docker-compose.yml .env root@167.88.36.13:/app/fededomino/

# 4. Iniciar containers
docker compose up -d --build
```

## Configuración de Nginx

El proxy reverso ya debería estar configurado. Si no, consulta `nginx.conf`:

```nginx
location / {
    proxy_pass http://localhost:5173;
    proxy_set_header Host $host;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
}

location /api {
    proxy_pass http://localhost:4000/api;
}

location /socket.io {
    proxy_pass http://localhost:4000/socket.io;
    proxy_buffering off;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "Upgrade";
}
```

## HTTPS con Let's Encrypt

```bash
# En el VPS
sudo certbot certonly --nginx -d fededomino.fededodo.org

# Nginx automáticamente usa los certificados
sudo systemctl reload nginx
```

## Verificación

### Comprobar que los containers están corriendo

```bash
docker compose ps
```

Esperado:
```
NAME                COMMAND                  STATUS
fededomino-server-1   "node packages/server..."   Up
fededomino-client-1   "serve -s dist -l 517..."   Up
```

### Comprobar logs

```bash
docker compose logs -f server   # Backend logs
docker compose logs -f client   # Frontend logs
```

### Comprobar conectividad

```bash
# Desde el VPS
curl http://localhost:4000/api/health
curl http://localhost:5173
```

## Variables de Entorno Requeridas

En `.env` debe haber:

```bash
# Vite (build time)
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_SERVER_URL=https://fededomino.fededodo.org

# Node.js
PORT=4000
NODE_ENV=production
CLIENT_URL=https://fededomino.fededodo.org
SERVER_URL=https://fededomino.fededodo.org

# Firebase (servidor)
FIREBASE_PROJECT_ID=...
FIREBASE_SERVICE_ACCOUNT='{...}'
```

## Puertos

| Servicio | Puerto Interno | Acceso |
|----------|---|---|
| Frontend (Vite) | 5173 | localhost:5173 (local) o proxy reverso |
| Backend (Express) | 4000 | localhost:4000 (local) o proxy reverso |
| Nginx Proxy | 80, 443 | público via fededomino.fededodo.org |

## Solución de Problemas

### 503 Service Unavailable
→ El proxy no puede conectar con los containers. Verifica:
- `docker compose ps` (¿están corriendo?)
- `docker compose logs` (¿hay errores?)
- Puertos correctos en docker-compose.yml

### CORS errors
→ Verifica que `CLIENT_URL` sea correcto en `.env` y en el backend.

### WebSocket (Socket.io) no funciona
→ El proxy debe permitir upgrades HTTP. Verifica nginx.conf tiene:
```nginx
proxy_set_header Upgrade $http_upgrade;
proxy_set_header Connection "Upgrade";
```

### Variables de entorno incorrectas en frontend
→ Las variables `VITE_*` se fijan en build time. Si cambias `.env`, reconstruye:
```bash
docker compose up -d --build
```

## Comandos Útiles

```bash
# Reiniciar containers
docker compose restart

# Parar containers
docker compose down

# Ver logs en tiempo real
docker compose logs -f

# Acceder a la shell del container
docker compose exec server bash
docker compose exec client bash

# Reconstruir sin cache
docker compose up -d --build --no-cache
```

## Notas de Seguridad

1. **Firebase Credentials**: El archivo `.env` contiene credenciales sensibles. Nunca lo hagas público.
2. **Variables Secretas**: Las variables `VITE_*` se incrustan en el bundle del cliente (son públicas por naturaleza de Vite).
3. **Token JWT**: Socket.io valida tokens JWT. Los tokens expiran y se renuevan automáticamente.

## Próximos Pasos

- [ ] Verificar que `https://fededomino.fededodo.org` responda correctamente
- [ ] Probar gameplay multiplayer
- [ ] Configurar monitoreo/alertas si lo requieres
- [ ] Rotar credenciales de Firebase cuando sea necesario
- [ ] Implementar respaldos de datos

---

**Preguntas o problemas?** Revisa los logs:
```bash
docker compose logs
```
