interface HelpTopic {
  id: string;
  title: string;
  summary: string;
  steps?: string[];
  bullets?: string[];
  tips?: string[];
  warning?: string;
}

const helpTopics: HelpTopic[] = [
  {
    id: "general",
    title: "Antes de empezar: ¿qué es este panel?",
    summary:
      "Este es el panel de administración de la tienda online Degustan. Desde acá gestionás lo que ven y compran los clientes en la web. No es la app del mostrador (POS): es la parte ecommerce.",
    bullets: [
      "Solo entran usuarios con rol admin (administrador).",
      "Los cambios que hagas acá impactan la web que usan los clientes.",
      "El botón «Actualizar datos» (arriba a la derecha) recarga la información por si acaba de entrar un pedido nuevo.",
      "Si algo no se ve actualizado, tocá «Actualizar datos» antes de preocuparte."
    ],
    tips: [
      "Usá Chrome o Edge en una computadora para trabajar más cómodo.",
      "Dejá esta pestaña abierta mientras preparás pedidos."
    ]
  },
  {
    id: "dashboard",
    title: "Resumen (pantalla principal)",
    summary:
      "Es la «foto del momento»: números rápidos para saber cómo va la tienda online sin entrar sección por sección.",
    bullets: [
      "Ventas web: cantidad total de pedidos hechos por la página.",
      "Pendientes: pedidos que todavía no terminaste de gestionar (estado pendiente u otros según tu criterio).",
      "Stock bajo: productos activos cuyo stock actual llegó al mínimo que configuraste. Son alertas para reponer.",
      "Ingresos: suma del dinero de las ventas web registradas."
    ],
    steps: [
      "Entrá a Resumen al abrir el panel.",
      "Mirá si hay productos en «Stock bajo»: tocá uno para ir directo a editarlo.",
      "Mirá «Últimos pedidos»: tocá un pedido para abrir su detalle en la sección Pedidos."
    ],
    tips: [
      "Revisá el resumen al menos una vez por día cuando hay ventas online.",
      "Stock bajo no significa que no se pueda vender: avisa que estás cerca de quedarte sin unidades."
    ]
  },
  {
    id: "products",
    title: "Productos",
    summary:
      "Acá cargás, editás y ocultás los productos que aparecen en el catálogo de la web. También subís la foto y controlás el stock.",
    steps: [
      "Para crear uno nuevo: completá el formulario de arriba y tocá «Crear producto».",
      "Para editar: en la tabla de abajo tocá «Editar» en el producto. El formulario se llena solo.",
      "Para ocultar sin borrar: «Ocultar». El producto deja de verse en la web pero sigue en el sistema.",
      "Para volver a mostrarlo: «Activar»."
    ],
    bullets: [
      "Código: identificador interno opcional (ej. GIN-001).",
      "Nombre y descripción: lo que lee el cliente en la ficha del producto.",
      "Precio compra: cuánto te cuesta a vos (referencia interna).",
      "Precio venta: cuánto paga el cliente. Es el que importa en la web.",
      "Stock actual: unidades disponibles. Al confirmar una compra en la web, este número baja solo.",
      "Stock mínimo: cuando el stock actual llega a este número, el producto aparece en alertas del Resumen.",
      "Categoría: agrupa productos (ej. Gin, Vinos, Sin alcohol).",
      "Imagen: elegís un archivo de tu PC; la web la sube a Cloudinary y guarda el link. No pegues links a mano salvo que sepas lo que hacés.",
      "Activo en catálogo: si está desmarcado, el producto no se muestra aunque exista.",
      "Destacado: productos que querés resaltar en la home o listados especiales."
    ],
    tips: [
      "Subí la imagen antes de guardar el producto para ver la vista previa.",
      "Si cambiás el precio, el cambio aplica a ventas nuevas; los pedidos viejos guardan el precio del momento.",
      "Ocultar es mejor que borrar: no perdés historial de ventas."
    ],
    warning:
      "Si dejás stock en 0, el cliente no podrá comprar ese producto aunque esté activo. Revisá stock después de recepcionar mercadería."
  },
  {
    id: "categories",
    title: "Categorías",
    summary:
      "Las categorías ordenan el catálogo. Ejemplo: «Gin», «Whisky», «Accesorios». Un producto puede tener una categoría o ninguna.",
    steps: [
      "Escribí nombre y descripción (opcional) en el formulario «Nueva categoría».",
      "Tocá «Crear categoría».",
      "La categoría aparece abajo en la lista.",
      "Al cargar o editar un producto, elegila en el desplegable «Categoría»."
    ],
    bullets: [
      "Nombre corto y claro: el cliente lo ve en filtros y fichas.",
      "Descripción: texto extra opcional; no es obligatoria.",
      "Desde acá solo se crean categorías; para «borrar» una categoría vieja contactá soporte técnico si hace falta."
    ],
    tips: [
      "No crees demasiadas categorías vacías: confunde al cliente.",
      "Antes de crear una nueva, mirá si ya existe una parecida en la lista."
    ]
  },
  {
    id: "orders",
    title: "Pedidos",
    summary:
      "Todos los pedidos que los clientes hacen por la web aparecen acá. Podés filtrarlos, cambiar su estado y ver el detalle para preparar o entregar.",
    steps: [
      "Entrá a Pedidos.",
      "Usá los botones de filtro (todos, pendiente, pagada, etc.) para ver solo los que te interesan.",
      "Cambiá el estado desde el desplegable en cada fila cuando avance el pedido.",
      "Tocá «Ver detalle» para abrir la ventana con datos del cliente, productos y totales.",
      "Desde el detalle podés «Imprimir pedido» para tener un remito en papel."
    ],
    bullets: [
      "Pendiente: pedido recién creado; falta confirmar pago o revisión.",
      "Pagada: el pago fue registrado (transferencia confirmada, Mercado Pago, etc.).",
      "Preparando: estás armando el pedido en el local.",
      "Enviada: salió para delivery o está listo según tu operación.",
      "Entregada: el cliente ya lo recibió o retiró.",
      "Cancelada: no se concretó; no preparar.",
      "Completada: ciclo cerrado (sin acciones pendientes).",
      "Método de pago: transferencia, Mercado Pago o efectivo (retiro en local).",
      "Tipo entrega: delivery (envío) o retiro en local.",
      "Delivery: el costo de envío suele ir a cargo del comprador según la política de la tienda."
    ],
    tips: [
      "Actualizá el estado a medida que avanzás: el equipo entiende en qué etapa está cada pedido.",
      "Imprimí el remito antes de preparar: tiene dirección, teléfono y lista de productos.",
      "Pedidos de retiro no retirados en 72 hs se consideran desistidos (política informada al cliente en checkout)."
    ],
    warning:
      "Cambiar un estado no devuelve dinero automáticamente. Si cancelás un pedido pagado, coordiná la devolución por fuera del sistema."
  },
  {
    id: "customers",
    title: "Clientes",
    summary:
      "Lista de clientes registrados en la web con sus datos de contacto. Sirve para consultar teléfono, email o dirección sin abrir pedido por pedido.",
    bullets: [
      "Nombre y documento: identificación del cliente.",
      "Email: donde recibe confirmaciones de compra.",
      "Teléfono y dirección: datos que cargó en su cuenta o en el checkout.",
      "Estado activo/inactivo: si la cuenta está habilitada en el sistema."
    ],
    tips: [
      "Si un cliente dice «no me llegó el mail», verificá acá que el email esté bien escrito.",
      "Para datos de un pedido puntual, Pedidos → Ver detalle suele tener info más completa de esa compra."
    ]
  },
  {
    id: "combos",
    title: "Combos (importante: no se cargan desde acá)",
    summary:
      "Los combos que el cliente ve en la web (/combos) se administran desde la aplicación de mostrador (POS) de Degustan, no desde este panel.",
    bullets: [
      "En la web el cliente puede agregar combos al carrito y comprarlos igual que productos sueltos.",
      "Si un combo no aparece o tiene foto rota, revisá en el sistema de mostrador que esté activo y publicado para web.",
      "Las fotos de combos del POS a veces usan rutas locales; lo ideal es subirlas a Cloudinary desde el desktop cuando sea posible."
    ],
    tips: [
      "Para cambiar precio o contenido de un combo, usá el POS.",
      "Este panel administra productos individuales; los combos son otro módulo."
    ]
  },
  {
    id: "telegram",
    title: "Telegram",
    summary:
      "Enviá promociones y mirá cuántos clientes conectaron su Telegram con la tienda. Los clientes vinculan desde «Mi cuenta» en la web, no desde acá.",
    bullets: [
      "Usuarios vinculados: clientes que conectaron su chat de Telegram con su cuenta web.",
      "Opt-in promos: de esos, cuántos aceptaron recibir promociones (checkbox en Mi cuenta).",
      "Bot OK / Sin config: si el servidor tiene configurado el bot de Telegram.",
      "Canal OK / Sin config: si hay un canal de Telegram para publicar promos masivas."
    ],
    steps: [
      "Completá título, descripción, precio y link de compra (URL de la web, ej. https://tutienda.com/combos/1).",
      "Opcional: subí una imagen; se guarda en Cloudinary.",
      "Elegí destino: solo mensajes directos (solo quien aceptó promos), solo canal, o ambos.",
      "Tocá «Enviar promoción».",
      "Confirmaciones de pedido por Telegram las elige el cliente en el checkout; no se envían desde acá."
    ],
    tips: [
      "Mensajes directos solo llegan a quien activó promos en Mi cuenta. Si dice 0 opt-in, nadie recibirá DM hasta que clientes lo activen.",
      "El canal es público o privado según lo hayas creado en Telegram; cualquier suscriptor del canal ve la promo.",
      "Probá primero con destino «Solo canal» antes de mandar a todos por DM.",
      "Guía técnica completa (BotFather, canal, variables): archivo docs/telegram-setup.md en el proyecto."
    ],
    warning:
      "No compartas el token del bot. Si Telegram dice «Sin config», faltan variables en el servidor (.env); eso lo configura quien administra el hosting."
  },
  {
    id: "flujo-cliente",
    title: "Qué hace el cliente en la web (para que entiendas el recorrido)",
    summary:
      "Resumen del camino del cliente. Te ayuda a saber qué deberías ver reflejado en el admin cuando alguien compra.",
    steps: [
      "Se registra o inicia sesión y verifica el email con el código de 4 dígitos.",
      "Navega catálogo y/o combos, agrega al carrito.",
      "Va a Checkout: elige delivery o retiro, pago, y confirma.",
      "Recibe email de confirmación. Si vinculó Telegram, puede recibir también un mensaje ahí.",
      "Vos ves el pedido en Admin → Pedidos y lo vas pasando de estado hasta entregado.",
      "Opcional: en Mi cuenta puede conectar Telegram y activar promos."
    ],
    tips: [
      "El carrito de combos se guarda en el navegador del cliente hasta que paga; si cambia de dispositivo, puede perder combos del carrito hasta que vuelva a agregarlos.",
      "Productos sueltos sí persisten en el servidor asociados a su cuenta."
    ]
  },
  {
    id: "problemas",
    title: "Problemas frecuentes y qué hacer",
    summary: "Si algo falla, probá esto antes de llamar a soporte.",
    bullets: [
      "No veo un pedido nuevo → «Actualizar datos». Si sigue sin aparecer, el cliente quizá no terminó el checkout.",
      "No puedo subir imagen → archivo muy grande (máx. ~5 MB) o sin conexión a Cloudinary.",
      "Producto no se ve en la web → revisá que esté «Activo» y con stock mayor a 0.",
      "Telegram no envía promos → revisá Bot OK y Canal OK; puede faltar configuración en el servidor.",
      "Promo DM a 0 enviados → ningún cliente tiene opt-in de promos activado.",
      "Error al guardar → revisá que precio venta y campos obligatorios estén completos."
    ],
    tips: [
      "Anotá el mensaje de error exacto si pedís ayuda técnica.",
      "Decí qué sección usabas y qué botón tocaste."
    ]
  }
];

export function AdminHelp() {
  return (
    <div className="admin-section admin-help">
      <div className="admin-card admin-help-intro">
        <p className="eyebrow">Manual del panel</p>
        <h3>Guía de ayuda para administradores</h3>
        <p>
          Acá explicamos cada parte del panel con palabras simples. No hace falta ser técnico: leé la sección que
          necesites y seguí los pasos numerados.
        </p>
      </div>

      <nav className="admin-card admin-help-index" aria-label="Índice de ayuda">
        <p className="eyebrow">Ir directo a</p>
        <div className="admin-help-links">
          {helpTopics.map((topic) => (
            <a key={topic.id} href={`#help-${topic.id}`}>
              {topic.title}
            </a>
          ))}
        </div>
      </nav>

      {helpTopics.map((topic) => (
        <article className="admin-card admin-help-topic" id={`help-${topic.id}`} key={topic.id}>
          <p className="eyebrow">Ayuda</p>
          <h3>{topic.title}</h3>
          <p className="admin-help-summary">{topic.summary}</p>

          {topic.steps && topic.steps.length > 0 && (
            <div className="admin-help-block">
              <h4>Paso a paso</h4>
              <ol>
                {topic.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          )}

          {topic.bullets && topic.bullets.length > 0 && (
            <div className="admin-help-block">
              <h4>Detalle</h4>
              <ul>
                {topic.bullets.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {topic.tips && topic.tips.length > 0 && (
            <div className="admin-help-block admin-help-tips">
              <h4>Consejos</h4>
              <ul>
                {topic.tips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>
          )}

          {topic.warning && (
            <p className="admin-help-warning">
              <strong>Atención:</strong> {topic.warning}
            </p>
          )}
        </article>
      ))}
    </div>
  );
}
