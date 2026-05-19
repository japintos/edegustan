# Degustan Drink-Store

Ecommerce profesional para una tienda de bebidas, integrado con la base MariaDB/MySQL existente de Degustan.

**Desarrollo:** Pintos Julio y Agustin Burgos para [WebXpert](https://www.webxpert.com.ar).

Credenciales de prueba local (si aplica en tu dump): `admin` / `admin123`.

---

## Stack

| Capa | Tecnología |
|------|------------|
| Backend | Node.js, Express, TypeScript, Sequelize |
| Frontend | React, TypeScript, Vite, Redux Toolkit |
| Base de datos | MariaDB / MySQL (`degustan_db`) |
| Seguridad | bcrypt, JWT, Helmet, CORS, rate limit, express-validator |
| Integraciones | SMTP, Cloudinary, Mercado Pago, Telegram Bot API |

---

## Estructura del proyecto

```text
client/                         Frontend React
server/                         API Express + bot Telegram
database/
  ecommerce_update.sql          SQL base del ecommerce
  client_user_link_update.sql   Vincular usuarios web con clientes
  account_profile_update.sql    Foto de perfil en usuarios
  delivery_options_update.sql   Delivery / retiro en ventas web
  telegram_update.sql           Telegram: chat_id, opt-in promos, tokens
docs/
  telegram-setup.md             Guía paso a paso: BotFather + canal
degustan07-05-26.sql            Dump de referencia de la BD
```

---

## Base de datos (HeidiSQL)

Ejecutar en orden sobre `degustan_db` (omitir los que ya corriste):

1. Importar dump inicial si la base no existe (`degustan07-05-26.sql` o equivalente).
2. `database/ecommerce_update.sql` — tablas y campos base del ecommerce.
3. `database/client_user_link_update.sql` — si hace falta vincular `clientes.usuario_id`.
4. `database/account_profile_update.sql` — foto de perfil web.
5. `database/delivery_options_update.sql` — tipo de entrega en pedidos web.
6. `database/telegram_update.sql` — integración Telegram (compatible MySQL/MariaDB).

El SQL incremental agrega, entre otras cosas:

- Rol `cliente` y verificación de email.
- Campos ecommerce en `productos`.
- Reutilización de `ventas` / `detalles_venta` para pedidos web (incluye líneas tipo `combo`).
- `carritos`, `carrito_items`, `transacciones_pago`.
- En `usuarios`: `telegram_chat_id`, `telegram_promo_opt_in`, `telegram_linked_at`.
- Tabla `telegram_link_tokens` para deep links de vinculación.

### Combos en el carrito

Los **productos** se guardan en `carrito_items` (API). Los **combos** se persisten en el navegador (`localStorage` por usuario) y se envían en el checkout como `combos: [{ comboId, cantidad }]`. No se modifica el esquema de `carrito_items` para combos.

---

## Configuración

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### `server/.env` — variables principales

| Grupo | Variables |
|-------|-----------|
| Base | `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` |
| Auth | `JWT_SECRET`, `JWT_EXPIRES_IN` |
| Email | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` |
| Pagos | `BANK_ACCOUNT_*`, `MERCADOPAGO_ACCESS_TOKEN` |
| Imágenes | `CLOUDINARY_*`, `CLOUDINARY_PROMO_FOLDER` (promos Telegram) |
| Telegram | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_CHANNEL_ID`, `TELEGRAM_LINK_TOKEN_MINUTES`, `TELEGRAM_USE_POLLING` |
| Opcional | `UPLOADS_DIR` — ruta local de imágenes del POS (`/uploads/combos/...`) |

Las imágenes de productos y promos se suben a Cloudinary desde el panel admin. La app guarda la URL en la base.

### Telegram (primera vez)

1. Ejecutar `database/telegram_update.sql` en HeidiSQL.
2. Seguir la guía detallada: **[docs/telegram-setup.md](docs/telegram-setup.md)**  
   (crear bot en @BotFather, canal, IDs, pruebas de vinculación y promos).
3. Completar variables `TELEGRAM_*` en `.env` y reiniciar el server.

---

## Instalación y desarrollo

```bash
npm install
npm run dev
```

- API: `http://localhost:4000/api`
- Web: `http://localhost:5173`

### Scripts

```bash
npm run dev       # API + web en paralelo
npm run build     # Compila backend y frontend
npm run start     # Producción: API + SPA estática
npm run lint      # Lint del frontend
```

---

## Funcionalidades web

### Cliente

- Catálogo de productos y **combos** (`/combos`).
- Carrito mixto (productos + combos).
- Checkout con delivery o retiro, transferencia / Mercado Pago / efectivo (retiro).
- **Mi cuenta:** perfil, contraseña, historial, **vincular Telegram**, opt-in de promos.
- Checkout opcional: confirmación del pedido por Telegram (además del email).

### Admin

- Dashboard, productos, categorías, pedidos, clientes.
- Subida de imágenes a Cloudinary.
- **Telegram:** audiencia vinculada, envío de promos (DM con opt-in, canal o ambos).

---

## Endpoints principales

### Auth y cuenta

- `POST /api/auth/register` · `POST /api/auth/login`
- `GET /api/auth/me` · `PUT /api/auth/me`
- `POST /api/auth/me/telegram/link` — enlace deep link para vincular bot
- `PATCH /api/auth/me/telegram/preferences` — opt-in promos (`promoOptIn: boolean`)

### Tienda

- `GET /api/products` · `GET /api/store/combos`
- `GET /api/cart` · `POST /api/cart/items`
- `POST /api/orders/checkout` — body: `shipping`, `paymentMethod`, `combos?`, `notifyTelegram?`
- `GET /api/orders`

### Admin

- `GET /api/admin/stats` · CRUD productos / categorías / pedidos
- `GET /api/admin/telegram/audience`
- `POST /api/admin/telegram/promo-image`
- `POST /api/admin/telegram/broadcast`

---

## Despliegue unificado (Railway u otro host)

Un solo servicio Node desde la raíz:

- **Build:** `npm ci` (o `npm install`) + `npm run build`
- **Start:** `npm run start`
- **NODE_ENV:** `production`

Con deploy unificado, el cliente usa `/api` automáticamente. Definí `CLIENT_URL` con la URL HTTPS pública para mails y Mercado Pago.

Si el frontend va en otro dominio, configurá `VITE_API_URL` apuntando a la API.

**Telegram en producción:** una sola instancia del bot debe usar polling con el mismo token (`TELEGRAM_USE_POLLING=true`). Ver [docs/telegram-setup.md](docs/telegram-setup.md).

---

## Notas operativas

- Administradores: rol `admin` existente en la BD.
- Clientes nuevos: rol `cliente`, verificación por código email.
- Compras: descuentan stock y registran `movimientos_stock`.
- Combos en web: imágenes del POS pueden usar rutas `/uploads/...`; opcionalmente apuntar `UPLOADS_DIR` o migrar imágenes a Cloudinary desde el desktop.
- Mercado Pago sin token: el pedido se crea y la transacción queda pendiente sin URL de checkout.
- Email de pedido: siempre se envía. Telegram es **adicional** y requiere vinculación previa.

---

## Ayuda y documentación

| Tema | Archivo |
|------|---------|
| Bot Telegram + canal (BotFather) | [docs/telegram-setup.md](docs/telegram-setup.md) |
| Migración Telegram en BD | [database/telegram_update.sql](database/telegram_update.sql) |
| Variables de entorno | [server/.env.example](server/.env.example) |
