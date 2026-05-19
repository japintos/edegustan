# Guía: Bot de Telegram y canal para Degustan

Esta guía explica **desde cero** cómo crear el bot con **BotFather**, configurar un **canal** de promociones y conectar todo con la tienda web Degustan.

> **Tiempo estimado:** 20–40 minutos la primera vez.  
> **Requisitos:** cuenta de Telegram (celular o desktop), SQL de `database/telegram_update.sql` ya ejecutado en HeidiSQL, servidor Degustan con acceso al archivo `server/.env`.

---

## Índice

1. [Qué vas a lograr](#1-qué-vas-a-lograr)
2. [Crear el bot con BotFather](#2-crear-el-bot-con-botfather)
3. [Configurar variables en el servidor](#3-configurar-variables-en-el-servidor)
4. [Probar que el bot responde](#4-probar-que-el-bot-responde)
5. [Crear el canal de promociones](#5-crear-el-canal-de-promociones)
6. [Obtener el ID del canal](#6-obtener-el-id-del-canal)
7. [Vincular clientes desde la web](#7-vincular-clientes-desde-la-web)
8. [Probar confirmaciones de pedido](#8-probar-confirmaciones-de-pedido)
9. [Enviar promociones desde Admin](#9-enviar-promociones-desde-admin)
10. [Solución de problemas](#10-solución-de-problemas)
11. [Checklist final](#11-checklist-final)

---

## 1. Qué vas a lograr

Con esta integración la tienda puede:

| Función | Cómo funciona |
|--------|----------------|
| **Vincular cuenta** | El cliente entra a **Mi cuenta → Conectar Telegram** y abre un enlace tipo `t.me/TuBot?start=link_xxxxx`. Al tocar **Start**, queda vinculado. |
| **Confirmación de pedido** | Además del email, el cliente puede recibir el resumen del pedido por Telegram (opcional en checkout). |
| **Promos por mensaje directo** | Solo a clientes que activaron **opt-in** en Mi cuenta. |
| **Promos en canal** | Publicación en un canal público o privado de Degustan. |

Variables que vas a completar en `server/.env`:

```env
TELEGRAM_BOT_TOKEN=          # Lo da BotFather
TELEGRAM_BOT_USERNAME=       # Nombre del bot SIN @ (ej: degustan_bot)
TELEGRAM_CHANNEL_ID=         # ID numérico del canal (ej: -1001234567890)
TELEGRAM_LINK_TOKEN_MINUTES=15
TELEGRAM_USE_POLLING=true
CLOUDINARY_PROMO_FOLDER=degustan/promos
```

---

## 2. Crear el bot con BotFather

**BotFather** es el bot oficial de Telegram para crear y administrar otros bots.

### Paso 2.1 — Abrir BotFather

1. Abrí Telegram (celular o [Telegram Web](https://web.telegram.org)).
2. En el buscador escribí: **@BotFather**
3. Entrá al chat verificado (tiene el check azul).
4. Tocá **Start** o escribí `/start`.

### Paso 2.2 — Crear el bot

1. Enviá el comando:

   ```
   /newbot
   ```

2. BotFather te pide un **nombre visible** (puede tener espacios). Ejemplo:

   ```
   Degustan Drink-Store
   ```

3. Luego pide un **username único** que termine en `bot`. Ejemplo:

   ```
   degustan_drinkstore_bot
   ```

   > Si ese nombre ya está ocupado, probá variantes: `degustan_tienda_bot`, `degustan_drinks_bot`, etc.

4. Si todo salió bien, BotFather responde con un mensaje similar a:

   ```
   Done! Congratulations on your new bot.
   ...
   Use this token to access the HTTP API:
   123456789:ABCdefGHIjklMNOpqrsTUVwxyz-1234567890
   ```

5. **Copiá y guardá ese token** en un lugar seguro. Es la contraseña del bot.

   ⚠️ **No lo subas a GitHub ni lo compartas.** Solo va en `server/.env`.

### Paso 2.3 — Anotar el username

Del mismo mensaje (o con `/mybots`), anotá el username **sin la arroba**:

| En Telegram | En `.env` |
|-------------|-----------|
| `@degustan_drinkstore_bot` | `degustan_drinkstore_bot` |

### Paso 2.4 — Configuración recomendada del bot (opcional)

En BotFather, con `/mybots` → elegís tu bot → **Edit Bot**:

| Opción | Recomendación |
|--------|----------------|
| **Edit Description** | Texto corto: *"Bot oficial de Degustan. Vinculá tu cuenta desde la web para recibir pedidos y promos."* |
| **Edit About** | Una línea similar. |
| **Edit Botpic** | Logo de Degustan (opcional). |
| **Edit Commands** | Ver abajo. |

Comandos sugeridos (BotFather → Edit Commands):

```
start - Vincular cuenta o ver instrucciones
```

> No hace falta crear comandos extra: la vinculación se hace con el enlace desde la web.

### Paso 2.5 — Privacidad del bot

Para recibir el `/start link_xxxxx` de cada cliente, el bot debe poder leer mensajes cuando el usuario le escribe.

Por defecto los bots **pueden** recibir mensajes directos. No actives "Privacy Mode" restrictivo salvo que sepas lo que hacés (`/mybots` → Bot Settings → Group Privacy → **Turn off** solo si más adelante usás grupos).

Para el flujo actual (chat privado + canal) **no necesitás cambiar nada extra**.

---

## 3. Configurar variables en el servidor

Abrí `server/.env` y completá:

```env
TELEGRAM_BOT_TOKEN=123456789:ABCdefGHIjklMNOpqrsTUVwxyz-1234567890
TELEGRAM_BOT_USERNAME=degustan_drinkstore_bot
TELEGRAM_CHANNEL_ID=
TELEGRAM_LINK_TOKEN_MINUTES=15
TELEGRAM_USE_POLLING=true
```

| Variable | Explicación |
|----------|-------------|
| `TELEGRAM_BOT_TOKEN` | Token completo de BotFather. |
| `TELEGRAM_BOT_USERNAME` | Username del bot **sin** `@`. |
| `TELEGRAM_CHANNEL_ID` | Lo completás en la sección 6 (podés dejarlo vacío al principio). |
| `TELEGRAM_LINK_TOKEN_MINUTES` | Minutos de validez del enlace de vinculación (15 por defecto). |
| `TELEGRAM_USE_POLLING` | `true` en desarrollo/local. El servidor consulta a Telegram periódicamente. |

Guardá el archivo y **reiniciá el servidor** (API Node):

```bash
cd server
npm run dev
```

En consola deberías ver algo como:

```
[telegram] Bot iniciado en modo polling
Degustan API running on http://localhost:4000
```

Si **no** aparece ese mensaje:

- Revisá que token y username estén bien.
- No dejes espacios extra en las variables.
- Verificá que el SQL de Telegram ya se ejecutó en la base.

---

## 4. Probar que el bot responde

1. En Telegram, buscá tu bot por username: `@degustan_drinkstore_bot`.
2. Tocá **Start**.
3. Debería responder algo como:

   > *Hola! Soy el bot de Degustan... Para vincular tu cuenta, iniciá sesión en la web...*

Si no responde:

- Confirmá que el servidor está corriendo.
- Revisá la consola del server por `[telegram:polling_error]`.
- Verificá que el token no tenga comillas mal puestas en `.env`.

---

## 5. Crear el canal de promociones

Un **canal** en Telegram es un medio de difusión: solo los administradores publican; los suscriptores leen.

### Paso 5.1 — Crear el canal

1. En Telegram: **Menú (☰) → Nuevo canal** (o **New Channel**).
2. Nombre sugerido: `Degustan Promos` o `Degustan Drink-Store`.
3. Descripción opcional: *Promociones y novedades de Degustan.*
4. Elegí tipo:
   - **Público** → tendrá un link tipo `t.me/degustan_promos` (recomendado para marketing).
   - **Privado** → solo entran con invitación.

### Paso 5.2 — Agregar el bot como administrador

⚠️ **Obligatorio** para que la web publique promos en el canal.

1. Entrá al canal recién creado.
2. Tocá el nombre del canal arriba → **Administradores** → **Agregar administrador**.
3. Buscá tu bot: `@degustan_drinkstore_bot`.
4. Activá al menos este permiso:
   - ✅ **Publicar mensajes** (Post messages)
5. Guardá.

> El bot **no** necesita ser dueño del canal; con permiso de publicar alcanza.

### Paso 5.3 — Publicar un mensaje de prueba (opcional)

Escribí manualmente un mensaje en el canal, por ejemplo: *"Canal de promos Degustan — prueba"*.  
Esto ayuda a obtener el ID en el paso siguiente.

---

## 6. Obtener el ID del canal

La API de Telegram usa un **ID numérico**, no el nombre `@degustan_promos`.

Formato típico: `-1001234567890` (siempre negativo en canales).

### Método A — Con @RawDataBot (más fácil para principiantes)

1. Agregá temporalmente al canal el bot **@RawDataBot** como administrador (o reenviá un post del canal).
2. Reenviá **cualquier mensaje del canal** al chat de @RawDataBot.
3. Te devuelve un JSON. Buscá algo como:

   ```json
   "forward_from_chat": {
     "id": -1001234567890,
     "title": "Degustan Promos",
     "type": "channel"
   }
   ```

4. Ese `id` es tu `TELEGRAM_CHANNEL_ID`.
5. Sacá a @RawDataBot del canal si ya no lo necesitás.

### Método B — Con @getidsbot

1. Reenviá un mensaje del canal a **@getidsbot**.
2. Te muestra el **Chat ID** del canal.

### Método C — Desde el navegador (si tenés el token del bot)

Con el servidor apagado o en otra ventana, abrí en el navegador:

```
https://api.telegram.org/bot<TU_TOKEN>/getUpdates
```

(reemplazá `<TU_TOKEN>` por el token real)

1. Publicá un mensaje en el canal (o pedile al bot que publique luego).
2. Refrescá la URL.
3. En el JSON buscá `"chat":{"id":-100...`.

### Completar `.env`

```env
TELEGRAM_CHANNEL_ID=-1001234567890
```

Reiniciá el servidor.

---

## 7. Vincular clientes desde la web

Flujo completo para probar vos mismo:

1. Ejecutá la web (`client`) y el `server`.
2. Registrate o iniciá sesión con un usuario de prueba.
3. Andá a **Mi cuenta**.
4. En la sección **Telegram**, tocá **Conectar Telegram**.
   - Se abre Telegram con un enlace tipo:  
     `https://t.me/degustan_drinkstore_bot?start=link_a1b2c3...`
5. En Telegram, tocá **Start** (o **Iniciar**).
6. El bot debe responder:

   > ✅ Telegram vinculado con tu cuenta Degustan...

7. Volvé a la web y tocá **Ya conecté, actualizar** (o recargá la página).
8. Deberías ver **Telegram conectado** y el checkbox de promos.

### Opt-in de promociones

- Las promos por **mensaje directo** solo van a quien activó:  
  *"Quiero recibir promociones y novedades por Telegram"*.
- El **email de pedido siempre se envía**; Telegram es adicional.

### Si el enlace expiró

Los enlaces duran 15 minutos (configurable). Si falla:

1. Generá uno nuevo desde Mi cuenta.
2. No reutilices un enlace viejo copiado hace mucho.

---

## 8. Probar confirmaciones de pedido

1. Con la cuenta ya vinculada, agregá productos al carrito.
2. Andá a **Checkout**.
3. Debería aparecer el checkbox: **Recibir confirmación del pedido por Telegram**.
4. Completá el pedido.
5. Revisá:
   - Email (como siempre).
   - Chat del bot en Telegram con el resumen del pedido.

Si el checkbox no aparece:

- El usuario no está vinculado (`telegramLinked = false`).
- O faltan `TELEGRAM_BOT_TOKEN` / `TELEGRAM_BOT_USERNAME` en `.env`.

---

## 9. Enviar promociones desde Admin

1. Entrá como **admin** a `/admin`.
2. En el menú lateral elegí **Telegram**.
3. Verificá el panel de audiencia:
   - Usuarios vinculados
   - Opt-in promos
   - Estado Bot / Canal

4. Completá el formulario:

   | Campo | Ejemplo |
   |-------|---------|
   | Título | Combo Gin Tonic |
   | Descripción | 2 gins + 4 tónicas a precio especial |
   | Precio | 15000 |
   | Link de compra | `https://tudominio.com/combos/3` |
   | Imagen | Opcional; se sube a Cloudinary (`degustan/promos`) |
   | Destino | DM / Canal / Ambos |

5. Tocá **Enviar promoción**.

### Destinos

| Opción | Qué hace |
|--------|----------|
| **Solo mensajes directos** | Envía a usuarios con opt-in activo. Si nadie lo tiene, error 409. |
| **Solo canal** | Publica en el canal (requiere `TELEGRAM_CHANNEL_ID` y bot admin). |
| **Mensajes directos y canal** | Las dos cosas. |

---

## 10. Solución de problemas

### Error: `Telegram no esta configurado en el servidor`

Faltan `TELEGRAM_BOT_TOKEN` o `TELEGRAM_BOT_USERNAME` en `.env`, o el server no se reinició.

### El bot no responde al Start

| Causa | Solución |
|-------|----------|
| Server apagado | `npm run dev` en `server/` |
| Token incorrecto | Regenerar en BotFather: `/mybots` → bot → **API Token** → Revoke/Generate |
| `[telegram:polling_error]` | Token inválido o otro proceso usando el mismo bot con polling |

> **Importante:** Solo **una** instancia del bot puede usar polling con el mismo token. No corras el server duplicado en dos PCs a la vez con el mismo token.

### Vinculación: "El enlace expiró o no es válido"

- Pasaron más de 15 minutos → generar enlace nuevo.
- El usuario ya usó ese token → generar otro.
- Base de datos sin tabla `telegram_link_tokens` → ejecutar de nuevo `database/telegram_update.sql`.

### No publica en el canal

| Causa | Solución |
|-------|----------|
| `TELEGRAM_CHANNEL_ID` vacío o mal | Revisar ID numérico `-100...` |
| Bot no es admin del canal | Agregarlo con permiso **Publicar mensajes** |
| ID del canal incorrecto | Usar método de reenvío a @getidsbot |

### Promos DM: "No hay clientes con promos por Telegram activadas"

Es normal si nadie activó el opt-in. Vinculá una cuenta de prueba y marcá el checkbox de promos en Mi cuenta.

### Cloudinary / imagen de promo falla

Revisá en `.env`:

```env
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_PROMO_FOLDER=degustan/promos
```

---

## 11. Checklist final

Marcá cuando completes cada paso:

- [ ] SQL `database/telegram_update.sql` ejecutado en HeidiSQL sin errores
- [ ] Bot creado en @BotFather
- [ ] `TELEGRAM_BOT_TOKEN` en `server/.env`
- [ ] `TELEGRAM_BOT_USERNAME` en `server/.env` (sin `@`)
- [ ] Servidor reiniciado; log `[telegram] Bot iniciado en modo polling`
- [ ] Bot responde al `/start` en Telegram
- [ ] Canal creado
- [ ] Bot agregado como admin del canal con permiso de publicar
- [ ] `TELEGRAM_CHANNEL_ID` configurado
- [ ] Vinculación probada desde Mi cuenta
- [ ] Opt-in de promos probado
- [ ] Checkout con notificación Telegram probado
- [ ] Promo de prueba enviada desde Admin

---

## Notas para producción (cuando subas el sitio)

- Mantené el token **solo** en variables de entorno del servidor (nunca en el frontend).
- Si más adelante tenés **dos servidores** con el mismo bot, desactivá polling en uno (`TELEGRAM_USE_POLLING=false`) o usá webhook (configuración avanzada, no incluida por defecto).
- El canal público puede compartirse en redes: `t.me/tu_canal_publico`.
- Recomendación: creá un bot **solo para producción** y otro para pruebas locales.

---

## Referencia rápida de archivos del proyecto

| Archivo | Rol |
|---------|-----|
| `database/telegram_update.sql` | Migración de base de datos |
| `server/.env` | Credenciales del bot y canal |
| `server/src/services/telegramService.ts` | Bot, vinculación, envío de mensajes |
| `client/src/pages/Account.tsx` | UI conectar Telegram + opt-in |
| `client/src/pages/Checkout.tsx` | Checkbox notificación pedido |
| `client/src/pages/Admin.tsx` | Panel envío de promos |

---

*Guía preparada para Degustan Drink-Store — integración Telegram (BotFather + canal + web).*
