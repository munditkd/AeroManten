# Desplegar AeroManten

AeroManten corre en un **droplet de DigitalOcean** ("doliarg"). Un cambio de
código se sube a GitHub (rama `main`) y después se despliega en el droplet.

---

## Datos del entorno

- **Droplet**: `doliarg`, IP `157.230.212.99`, ID `601134947`. Ubuntu 24.04,
  1 vCPU / 2 GB RAM, Node 22.
- **Carpeta de la app**: `/home/deploy/aeromanten`, bajo el usuario **`deploy`**
  (el repo le pertenece a `deploy`, no a `root` — importante: ver más abajo).
- **Proceso**: administrado con **PM2** (proceso `aeromanten`, modo `fork`). Next
  escucha en el puerto `3000`; **nginx** en el `80` hace de proxy inverso.
- **Base de datos**: MySQL local `aeromanten_test` en `localhost:3306` (se llama
  "test" por historia, pero es la base de producción de este droplet). La conexión
  está en `/home/deploy/aeromanten/.env`.

## Acceso al servidor

El acceso normal es por **SSH** con la clave local `id_ed25519` (es la misma que
en DigitalOcean figura como "clavemundi"). Esa clave tiene una **passphrase**.

Si no se puede entrar por SSH (passphrase perdida, consola web que falla con
"All configured authentication methods failed"), el camino que funciona es la
**Recovery Console** de DigitalOcean:

1. Droplet → **Settings** → bajar hasta **"Recovery console"** → **Launch Console**.
2. En `login:` escribir `root`. Si pide cambiar/resetear la contraseña, usar
   **"Reset root password"** desde el panel (manda una temporal al email de la
   cuenta); en el primer login obliga a cambiarla.
3. Ya como `root`, pasar al usuario de la app:
   ```bash
   su - deploy
   ```

> ⚠️ **Nunca** usar "Restore base image", "Rebuild" ni "Destroy" del droplet:
> borran la app y la base de datos de producción.

## Procedimiento de actualización

Siempre como usuario **`deploy`** (si entraste como root, `su - deploy` primero —
si hacés `git pull`/`build` como root, los archivos quedan con dueño root y la app,
que corre como `deploy`, falla):

```bash
cd ~/aeromanten
git pull origin main
npm install --include=dev
npx prisma generate
npx prisma db push          # SOLO si cambió prisma/schema.prisma (crea columnas/tablas nuevas)
rm -rf .next && npm run build
pm2 restart aeromanten
```

Verificar que arrancó bien:

```bash
pm2 logs aeromanten --lines 20 --nostream
```

Tiene que mostrar `✔ Ready in ...` con la versión nueva y sin errores de arranque.

## Primer usuario admin

En una base **vacía**, el **primer usuario que se registra queda ADMIN
automáticamente** (ver `app/api/register/route.ts`), así que alcanza con entrar
a `/register` y crear la cuenta. No hace falta tocar la base.

Si por algún motivo necesitás promover a mano (o activar un usuario sin email):

```sql
UPDATE users SET role = 'ADMIN', emailVerified = NOW() WHERE email = 'tu-email@ejemplo.com';
```

## Notas

- **`prisma db push` funciona directamente en el droplet.** Si el cambio de schema
  es seguro (p. ej. una columna opcional nueva), no pide `--accept-data-loss`. Si lo
  pide, **frená y revisá** el resumen antes de confirmar.
- Justo después de un deploy, en el log de errores aparecen líneas tipo
  **"Failed to find Server Action" / "Server Reference ID did not match"**: son
  transitorias y esperables (navegadores que tenían la página vieja abierta). Se
  resuelven recargando con `Ctrl+Shift+R`. No es un bug del código.
- **No** correr `npm audit fix --force` ni actualizar Prisma a la 8.x: rompen la app.
- El build en un droplet de 2 GB tarda unos minutos; es normal. Si el proceso muere
  con "Killed" (falta de memoria), reintentar o liberar memoria antes de buildear.

---

## Instalar una instancia nueva "solo software" en otro dominio

Procedimiento para levantar una instancia **limpia** (sin datos) de AeroManten
para un dominio nuevo, mostrando **solo el software** (sin el sitio público de
publicidad): la home va directo al `/login` y las páginas promocionales quedan
bloqueadas. Puede convivir con otras apps en el mismo droplet (ej. un Dolibarr).
Basado en el despliegue real de `dynamyk.com.ar` (diciembre 2026).

### 0. Requisitos

- Un droplet DigitalOcean (Ubuntu 24.04). **2 GB de RAM** o, si es de 1 GB,
  agregarle **2 GB de swap** (el build de Next no entra en 1 GB sin swap).
- El **dominio apuntando a la IP del droplet** (registros A `@` y `www`).
- MySQL/MariaDB y nginx (si ya hay otra app, normalmente ya están instalados).
- Acceso por SSH al droplet.

```bash
# Swap de 2 GB (solo si el droplet tiene 1 GB de RAM y no hay swap)
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```

### 1. Node 22 + PM2 (si faltan)

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs
npm install -g pm2
```

### 2. Base de datos limpia

Una base **nueva y vacía** + un usuario dedicado (no se toca la base de la otra app):

```bash
mysql <<'SQL'
CREATE DATABASE aeromanten_NUEVO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'aeromanten'@'127.0.0.1' IDENTIFIED BY 'PONER_UN_PASSWORD';
GRANT ALL PRIVILEGES ON aeromanten_NUEVO.* TO 'aeromanten'@'127.0.0.1';
FLUSH PRIVILEGES;
SQL
```

### 3. Código + `.env`

```bash
su - deploy -c 'git clone https://github.com/munditkd/AeroManten.git ~/aeromanten'
```

Crear `/home/deploy/aeromanten/.env` (dueño `deploy`, `chmod 600`):

```
DATABASE_URL="mysql://aeromanten:PASSWORD@127.0.0.1:3306/aeromanten_NUEVO"
AUTH_SECRET="<generar: openssl rand -base64 32>"
NEXTAUTH_URL="https://NUEVO-DOMINIO"
BREVO_API_KEY="xkeysib-...."          # ver paso 7 (Brevo)
EMAIL_FROM="AeroManten <remitente-verificado-en-brevo>"
REQUIRE_EMAIL_VERIFICATION="true"     # exige confirmar el email antes de entrar
APP_SOLO_SOFTWARE="true"              # oculta los links de publicidad en header/footer
```

> `APP_SOLO_SOFTWARE="true"` oculta los menúes de publicidad (Servicios/
> Nosotros/Contacto) en el encabezado y el pie; se complementa con el redirect
> de `/` → `/login` y el bloqueo de esas rutas en nginx (paso 6).

### 4. Instalar, migrar (base limpia) y buildear

```bash
su - deploy -c 'cd ~/aeromanten && npm install --include=dev && npx prisma generate && npx prisma db push && rm -rf .next && npm run build'
```

`prisma db push` sobre la base vacía crea todas las tablas **sin datos** = instancia limpia.

### 5. PM2 (puerto 3000) + arranque en boot

```bash
su - deploy -c 'cd ~/aeromanten && pm2 start npm --name aeromanten-NUEVO -- start && pm2 save'
pm2 startup systemd -u deploy --hp /home/deploy   # correr lo que imprima, o este mismo
su - deploy -c 'pm2 save'
```

> Si en el droplet ya corre otra instancia de AeroManten en el 3000, usá otro
> puerto (ej. `PORT=3001 pm2 start ...`) y apuntá el nginx a ese puerto.

### 6. nginx "solo software" + SSL

`/etc/nginx/sites-available/NUEVO-DOMINIO` — la home redirige al login y las
páginas de publicidad (`/servicios`, `/nosotros`, `/contacto`) se bloquean:

```nginx
server {
    listen 80;
    server_name NUEVO-DOMINIO www.NUEVO-DOMINIO;

    location = / { return 302 /login; }
    location ~ ^/(servicios|nosotros|contacto)(/|$) { return 404; }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
ln -sf /etc/nginx/sites-available/NUEVO-DOMINIO /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx -d NUEVO-DOMINIO -d www.NUEVO-DOMINIO --non-interactive --agree-tos --redirect
```

### 7. Brevo (email de verificación)

La app manda los mails por la **API HTTP de Brevo** (ver `lib/brevo.ts`). Para la
instancia nueva:

1. **IP autorizada:** en Brevo → *Security → Authorized IPs*
   (https://app.brevo.com/security/authorised_ips) **agregar la IP del droplet**.
   Si no, la API responde `401 unauthorised IP` y no sale ningún mail.
2. **Remitente (`EMAIL_FROM`):** tiene que ser un remitente **verificado** en
   Brevo (*Senders*). Para un dominio nuevo, lo prolijo es crear y verificar
   `no-reply@NUEVO-DOMINIO`; si no, se puede reusar uno ya verificado.
3. **API key (`BREVO_API_KEY`):** una sola key sirve para todas las instancias.
   Validarla y listar remitentes sin mandar mail:
   ```bash
   curl -s -H "api-key: $BREVO_API_KEY" https://api.brevo.com/v3/account   # 200 = OK
   curl -s -H "api-key: $BREVO_API_KEY" https://api.brevo.com/v3/senders   # active:true = verificado
   ```

### 8. Primer usuario (autónomo)

Con `REQUIRE_EMAIL_VERIFICATION="true"` y la base vacía, el onboarding es solo:

1. La persona entra a `https://NUEVO-DOMINIO/register` y crea su cuenta → queda
   **ADMIN** (primer usuario) automáticamente.
2. Recibe el mail **"Verificá tu email"** y hace clic en el link (activa la cuenta).
3. Entra por `/login` → `/admin`.

Si el mail no llega (deliverability), se puede activar la cuenta por base:
`UPDATE users SET emailVerified = NOW() WHERE email = '...';`
