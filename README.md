# PerplexityBank | REVOLUT

Prototipo académico de banca en línea desarrollado por el equipo **PerplexityRiwi**, como parte de la formación en desarrollo de software en Riwi. La aplicación permite gestionar usuarios, cuentas bancarias, operaciones financieras e historial de movimientos mediante una API REST simulada.

**Banco elegido:** Revolut. La propuesta visual toma como referencia su identidad bancaria y los mockups del equipo. Este proyecto no está afiliado a Revolut ni presta servicios financieros reales. Todos los datos y las operaciones son de demostración.

- **Repositorio:** [PerplexityRiwi/PerplexityBank](https://github.com/PerplexityRiwi/PerplexityBank)
- **Gestión del proyecto:** [Jira Software — Proyecto PERP](https://perplexityriwi.atlassian.net/jira/software/projects/PERP/summary).
- **Enunciado:** [Requisitos del proyecto](https://gist.github.com/Janner-GP/6d7c1f1aeb840681c319d685b6f4dcb3)
- **Estado:** seis módulos obligatorios y funcionalidades adicionales implementados; evidencias y preparación de la entrega pendientes de completar.

## Índice

- [Integrantes](#integrantes)
- [Funcionalidades](#funcionalidades)
- [Stack tecnológico](#stack-tecnológico)
- [Instalación y ejecución](#instalación-y-ejecución)
- [Usuarios y datos de prueba](#usuarios-y-datos-de-prueba)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Modelo de datos](#modelo-de-datos)
- [Guía de marca](#guía-de-marca)
- [Decisiones técnicas](#decisiones-técnicas)
- [Cambiar de backend](#cambiar-de-backend)
- [Trabajo colaborativo](#trabajo-colaborativo)
- [Pruebas funcionales](#pruebas-funcionales)
- [Capturas y evidencias](#capturas-y-evidencias)
- [Entregables](#entregables)

## Integrantes

| Integrante | Equipo |
| --- | --- |
| Juan Daniel Ortiz Cadavid | PerplexityRiwi |
| Neider Andrés Acevedo | PerplexityRiwi |
| Emmanuel Silva | PerplexityRiwi |
| Diddier Muñóz | PerplexityRiwi |

El historial de commits y los pull requests del repositorio registran las contribuciones individuales.

## Funcionalidades

### M1. Autenticación

| Historia de usuario | Funcionalidad |
| --- | --- |
| PERP-11 | Registro por pasos: nombre, documento, fecha de nacimiento, correo, teléfono y contraseña. Validación de campos y prevención de documentos, correos y teléfonos duplicados. |
| PERP-12 | Cálculo de edad con fecha de nacimiento; los menores de 18 años no pueden registrarse y reciben un aviso para acudir a la oficina más cercana. |
| PERP-13 | Inicio de sesión validado contra JSON Server. |
| PERP-14 | Persistencia del identificador de sesión en `localStorage`. |
| PERP-16 | Protección de rutas privadas y verificación del estado del usuario. |
| PERP-17 | Cierre de sesión con confirmación. |

### M2. Dashboard

| Historia de usuario | Funcionalidad |
| --- | --- |
| PERP-18 | Saludo personalizado con el nombre del usuario autenticado. |
| PERP-19 | Saldo total consolidado de las cuentas activas. |
| PERP-20 | Tarjetas de cuentas con tipo, número enmascarado y saldo. |
| PERP-21 | Cinco movimientos más recientes del usuario. |
| PERP-22 | Accesos rápidos a transferencias, depósitos, retiros e historial. |

### M3. Cuentas

| Historia de usuario | Funcionalidad |
| --- | --- |
| PERP-23 | Listado de las cuentas pertenecientes al usuario autenticado. |
| PERP-24 | Apertura de cuentas de ahorros o corriente con número generado automáticamente. |
| PERP-25 | Detalle de una cuenta y sus cinco movimientos más recientes. |
| PERP-26 | Bloqueo y desbloqueo de cuentas con confirmación; una cuenta bloqueada no puede participar en operaciones. |

### M4. Operaciones

| Historia de usuario | Funcionalidad |
| --- | --- |
| PERP-27 | Depósito en una cuenta propia. |
| PERP-28 | Retiro desde una cuenta propia. |
| PERP-29 | Transferencia entre cuentas propias. |
| PERP-30 | Transferencia a terceros mediante el número de cuenta destino. |

Los flujos comprueban la selección y el estado de las cuentas, la validez del monto y el saldo disponible cuando corresponde. Antes de realizar una operación se solicita confirmación. Al finalizar se actualizan los saldos, se registran los movimientos asociados y se muestra el resultado al usuario con el resumen de la operación.

### M5. Historial de movimientos

| Historia de usuario | Funcionalidad |
| --- | --- |
| PERP-31 | Consulta de los movimientos del usuario. |
| PERP-32 | Filtros por cuenta, tipo de movimiento y rango de fechas. |
| PERP-33 | Paginación de diez registros por página. |
| PERP-34 | Formato de pesos colombianos (COP) y distinción visual entre ingresos y egresos. |

### M6. Perfil

| Historia de usuario | Funcionalidad |
| --- | --- |
| PERP-35 | Consulta y edición de datos personales; el documento no es editable. |
| PERP-36 | Cambio de contraseña con validación de la contraseña actual. |

### Funcionalidades adicionales

| Historia de usuario | Funcionalidad | Estado |
| --- | --- | --- |
| PERP-38 | Pago de servicios a partir de un catálogo de servicios; registro como egreso en el historial. | Implementado |
| PERP-39 | Metas de ahorro con aportes, retiros y cancelación, asociadas a una cuenta. | Implementado |
| PERP-40 | Simulación de crédito de cuota fija y CDT con tasas académicas según plazo, sin persistencia. | Implementado |
| PERP-41 | Gráficas de ingresos y gastos con Chart.js. | Implementado |
| PERP-42 | Exportación de los movimientos filtrados a CSV. | Implementado |
| PERP-43 | Administración de usuarios, cambio de roles, bloqueo y desbloqueo, historial global con filtros y paginación. | Implementado |
| PERP-44 | Modo oscuro con preferencia persistente. | Implementado |
| PERP-45 | Despliegue del frontend. | Pendiente de confirmar y agregar enlace |

Además, se implementó el almacenamiento de contraseñas mediante derivación criptográfica PBKDF2-SHA-256.

## Stack tecnológico

| Tecnología | Versión / tipo | Aplicación |
| --- | --- | --- |
| HTML5 | Semántico | Estructura de formularios, navegación, tablas y vistas. |
| Tailwind CSS | `3.4.19` | Diseño responsive, utilidades y componentes reutilizables. |
| CSS | CSS personalizado | Variables de marca, estados visuales, accesibilidad y temas. |
| JavaScript | ES6+, ES Modules | DOM, eventos, `fetch`, `async/await`, validaciones y lógica de negocio. |
| JSON Server | `1.0.0-beta.15` | API REST simulada a partir de `db.json`. |
| SweetAlert2 | `11` (CDN) | Confirmaciones, advertencias, errores y mensajes de éxito. |
| Animate.css | `4.1.1` (CDN) | Animaciones de entrada y feedback visual. |
| Chart.js | `4.5.1` (CDN) | Visualización de ingresos y gastos. |
| Web Crypto API | Nativa del navegador | Hash de contraseñas con PBKDF2 y sal aleatoria. |
| Intl API | Nativa del navegador | Formato de fechas y moneda colombiana. |
| Git, GitHub y Jira | Control de versiones y gestión | Ramas, pull requests, historias de usuario y sprints. |

El frontend se desarrolló sin React, Vue, Angular ni otros frameworks de JavaScript. Las librerías servidas por CDN y la tipografía web requieren conexión a Internet para cargarse.

## Instalación y ejecución

### Requisitos

- Git.
- Node.js y npm en una versión compatible con las dependencias del proyecto.
- Navegador web moderno.
- VS Code con Live Server, o Python 3 para servir los archivos estáticos.

### 1. Clonar e instalar dependencias

```bash
git clone https://github.com/PerplexityRiwi/PerplexityBank.git
cd PerplexityBank
npm ci
npm run build:css
```

`npm ci` instala las dependencias fijadas en `package-lock.json`. Si se modifica `package.json`, se debe ejecutar `npm install` y actualizar también el lockfile.

`npm run build:css` compila `src/styles/app.css` y genera `assets/css/app.css`, que es la hoja de estilos utilizada por las vistas.

### 2. Levantar la API simulada

En la raíz del proyecto, abrir una terminal y ejecutar:

```bash
npx json-server db.json --port 3000
```

La API estará disponible en `http://localhost:3000`. Para comprobar que funciona, abrir [http://localhost:3000/users](http://localhost:3000/users) en el navegador.

> Se utiliza JSON Server `1.0.0-beta.15`, fijado como dependencia de desarrollo en `package.json` y registrado en `package-lock.json`. Es importante conservar esta versión porque la sintaxis de filtros, ordenamiento y paginación cambia entre versiones. `npm ci` instala la versión documentada.

### 3. Levantar el frontend

Con Live Server, abrir `index.html` y seleccionar **Open with Live Server**. Alternativamente, abrir una segunda terminal y ejecutar:

```bash
python -m http.server 5500
```

Abrir [http://localhost:5500](http://localhost:5500). Si Live Server utiliza otro puerto, ingresar a la dirección que indique la extensión.

Mantener ambos servidores en ejecución. El puerto `3000` corresponde a la API y el `5500` al frontend. Los ES Modules y Web Crypto requieren servir la página mediante HTTP en localhost o HTTPS, en lugar de abrir el archivo directamente con `file://`.

### Desarrollo de estilos (opcional)

Para editar HTML, clases de Tailwind o CSS de marca, dejar una tercera terminal ejecutando:

```bash
npm run dev:css
```

Este comando recompila el CSS al guardar cambios. No es necesario para usar la aplicación si el CSS ya se generó. `node_modules/` está excluido mediante `.gitignore`; la hoja compilada `assets/css/app.css` sí está versionada.

### Detener los servicios

Presionar `Ctrl+C` en las terminales correspondientes. Las modificaciones realizadas desde la aplicación se guardan en `db.json`. Antes de las pruebas, conservar una copia de los datos semilla para poder restaurarlos sin perder información importante.

## Usuarios y datos de prueba

Las siguientes credenciales pertenecen exclusivamente a la base de datos de demostración. No utilizar información personal ni contraseñas reales en este prototipo.

| Rol | Correo | Contraseña de prueba | Estado |
| --- | --- | --- | --- |
| Cliente 1 | `holi@gmail.com` | `123456789` | Activo |
| Cliente 2 | `cliente3@example.com` | `cliente123456` | Activo |
| Administrador | `admin@gmail.com` | `admin123456789` | Activo |

Al iniciar sesión como cliente, se abre el dashboard. Al iniciar sesión como administrador, se abre el panel administrativo, desde donde se puede gestionar a los demás usuarios y consultar las transacciones globales.

### Prueba de registro de un menor de edad

Desde la página de registro, ingresar datos ficticios que no estén registrados:

| Campo | Valor de ejemplo |
| --- | --- |
| Nombre | Usuario Menor de Prueba |
| Documento | `900000003` |
| Fecha de nacimiento | `2012-05-10` (menor de edad en 2026; ajustar la fecha si se prueba en años posteriores) |
| Correo | `menor@example.com` |
| Teléfono | `3005550199` |
| Contraseña | `PruebaMenor123` |

El resultado esperado es una advertencia de SweetAlert2 indicando que debe acercarse a la oficina más cercana. El formulario no debe crear el usuario en `/users`. Este caso es un intento de registro rechazado, no una cuenta habilitada en la base de datos.

### Datos semilla existentes

| Colección | Registros actuales | Observación |
| --- | ---: | --- |
| `users` | 3 | Dos clientes y un administrador. |
| `accounts` | 5 | Cuatro activas y una bloqueada. |
| `transactions` | 32 | Depósitos, retiros, transferencias y seis pagos de servicios. |
| `services` | 6 | Catálogo de servicios. |
| `savingsGoals` | 3 | Metas de ahorro de los usuarios. |

| Número de cuenta | Titular de prueba | Tipo | Saldo inicial de demostración | Estado |
| --- | --- | --- | ---: | --- |
| `00010001` | Cliente 1 | Ahorros | $730.000 | Activa |
| `00010002` | Cliente 1 | Corriente | $700.000 | Activa |
| `00010003` | Cliente 1 | Ahorros | $505.000 | Bloqueada |
| `00010004` | Administrador | Ahorros | $770.000 | Activa |
| `00010005` | Cliente 2 | Ahorros | $550.000 | Activa |

El saldo activo consolidado del cliente 1, antes de ejecutar operaciones nuevas, es de $1.430.000 COP. La cuenta bloqueada permanece visible en el listado de cuentas, pero no se incluye en ese saldo disponible. El cliente 2 cuenta con $550.000 COP y tres movimientos propios; su cuenta permite probar transferencias a terceros.

> **Entregable E3 cumplido:** la base de datos contiene tres usuarios, cinco cuentas y treinta y dos transacciones. Cumple o supera los mínimos de la rúbrica (3 usuarios, 5 cuentas y 15 transacciones). El caso de registro de un menor de edad se prueba mediante el formulario y no corresponde a un usuario registrado, ya que la aplicación debe rechazarlo.

## Estructura del proyecto

```text
PerplexityBank/
├── index.html                       # Inicio de sesión
├── pages/
│   ├── registro.html                # M1. Registro
│   ├── dashboard.html               # M2. Dashboard
│   ├── cuentas.html                 # M3. Cuentas
│   ├── operaciones.html             # M4. Operaciones y pagos
│   ├── historial.html               # M5. Historial, gráficas y CSV
│   ├── perfil.html                  # M6. Perfil
│   ├── metas-ahorro.html             # Metas de ahorro
│   ├── simuladores.html              # Crédito y CDT
│   └── admin.html                   # Panel administrativo
├── src/
│   ├── styles/
│   │   └── app.css                  # Tailwind, variables y componentes CSS
│   ├── modules/
│   │   ├── auth/                    # Registro, login y protección de rutas
│   │   ├── dashboard/               # Saludo, saldo, tarjetas y movimientos
│   │   ├── cuentas/                 # Listado, apertura, detalle y bloqueo
│   │   ├── operaciones/             # Depósito, retiro, transferencias y pagos
│   │   ├── historial/               # Listado, gráficas y exportación CSV
│   │   ├── perfil/                  # Edición de datos y contraseña
│   │   ├── ahorros/                 # Gestión de metas de ahorro
│   │   ├── simuladores/             # Cálculos y formularios de simulación
│   │   └── admin/                   # Acceso, clientes y transacciones globales
│   ├── services/
│   │   ├── config.js                # URL base de la API
│   │   ├── usuarios.js
│   │   ├── cuentas.js
│   │   ├── depositos.js
│   │   ├── retiros.js
│   │   ├── transferencias.js
│   │   ├── transacciones.js
│   │   ├── pagos-servicios.js
│   │   └── metas-ahorro.js          # Comunicación con la API REST
│   └── shared/
│       ├── sesion.js
│       ├── contrasenas.js
│       ├── menu-lateral.js
│       └── tema.js                  # Lógica compartida
├── assets/
│   └── css/
│       └── app.css                  # CSS compilado
├── docs/
│   └── mapa-de-vistas.md            # Referencia inicial de vistas y selectores
├── db.json                         # Base de datos simulada
├── tailwind.config.js              # Configuración de Tailwind 3
├── package.json                    # Dependencias y scripts npm
├── package-lock.json               # Versiones de dependencias
├── .gitignore                      # Exclusiones de Git
└── README.md                       # Documentación general
```

La carpeta `modules` agrupa la lógica de interfaz por módulo funcional. `services` contiene las consultas y operaciones sobre la API, y `shared` concentra funcionalidades reutilizadas en diversas vistas. El [mapa de vistas](docs/mapa-de-vistas.md) corresponde a la planificación inicial; su correspondencia con los selectores definitivos debe mantenerse actualizada conforme evolucione el proyecto.

## Modelo de datos

El archivo `db.json` contiene colecciones independientes de objetos JSON. Cada entidad tiene un identificador `id` de tipo cadena. Los montos son números expresados en pesos colombianos; las fechas de movimientos utilizan el formato ISO 8601.

### Entidades y relaciones

| Colección | Campos principales | Finalidad |
| --- | --- | --- |
| `users` | `id`, `nombre`, `documento`, `fechaNacimiento`, `correo`, `telefono`, `contrasena`, `rol`, `bloqueado` | Datos de usuarios, hash de contraseña y permisos del prototipo. |
| `accounts` | `id`, `userId`, `tipo`, `numero`, `saldo`, `bloqueada`, `fechaApertura` | Cuentas bancarias de cada usuario. |
| `transactions` | `id`, `accountId`, `type`, `amount`, `description`, `targetAccount`, `balanceAfter`, `date` | Registro de ingresos y egresos de cada cuenta. |
| `services` | `id`, `nombre`, `categoria`, `descripcion`, `referenciaLabel`, `placeholderReferencia`, `activo` | Catálogo de servicios que se pueden pagar. |
| `savingsGoals` | `id`, `userId`, `accountId`, `nombre`, `descripcion`, `montoObjetivo`, `montoActual`, `fechaLimite`, `estado`, `createdAt`, `updatedAt` | Metas de ahorro vinculadas a un usuario y una cuenta. |

```mermaid
erDiagram
    USERS ||--o{ ACCOUNTS : posee
    ACCOUNTS ||--o{ TRANSACTIONS : registra
    USERS ||--o{ SAVINGS_GOALS : crea
    ACCOUNTS ||--o{ SAVINGS_GOALS : financia
    SERVICES o|--o{ TRANSACTIONS : referencia
```

- `accounts.userId` referencia `users.id`.
- `transactions.accountId` referencia `accounts.id`.
- `transactions.targetAccount` almacena el número de la otra cuenta cuando aplica, o `null`.
- En un pago de servicios, la transacción incluye `serviceId`, `serviceName` y `serviceReference`; `serviceId` corresponde al catálogo `services`.
- `savingsGoals.userId` y `savingsGoals.accountId` vinculan la meta con su propietario y la cuenta utilizada.
- El documento y el número de cuenta son cadenas, preservando posibles ceros iniciales. Los identificadores se mantienen consistentes entre colecciones para que los filtros de JSON Server funcionen correctamente.

### Tipos de transacción

| Valor de `type` | Clasificación |
| --- | --- |
| `deposito` | Ingreso |
| `retiro` | Egreso |
| `transferencia_envio` | Egreso de la cuenta origen |
| `transferencia_recepcion` | Ingreso de la cuenta destino |
| `pago_servicio` | Egreso |

Las transferencias generan un movimiento de salida y otro de entrada. Los aportes y retiros de las metas de ahorro también registran los cambios en el saldo de la cuenta asociada, utilizando los tipos de retiro y depósito según corresponda.

### API REST simulada

URL base: `http://localhost:3000`.

| Método y ruta | Uso |
| --- | --- |
| `GET /users?correo=...` | Buscar al usuario durante el inicio de sesión. |
| `POST /users` | Registrar un nuevo usuario. |
| `GET /users/:id` | Consultar perfil, rol y estado. |
| `PATCH /users/:id` | Actualizar datos personales o, desde el flujo administrativo, rol y bloqueo. |
| `GET /accounts?userId=...` | Consultar las cuentas del usuario. |
| `GET /accounts/:id` | Obtener el estado y saldo de una cuenta. |
| `POST /accounts` | Abrir una cuenta. |
| `PATCH /accounts/:id` | Actualizar saldo o estado de bloqueo. |
| `GET /transactions?accountId=...&_sort=-date` | Consultar movimientos de una cuenta, del más reciente al más antiguo. |
| `POST /transactions` | Registrar un movimiento. |
| `GET /services` | Consultar el catálogo de servicios. |
| `GET /savingsGoals?userId=...&_sort=-createdAt` | Consultar las metas del usuario. |
| `POST /savingsGoals` | Crear una meta. |
| `PATCH /savingsGoals/:id` | Actualizar el progreso o estado de una meta. |

Ejemplo de consulta paginada compatible con la versión utilizada:

```text
GET /transactions?accountId=acc-001&_sort=-date&_page=1&_per_page=10
```

Cuando se utiliza `_page`, JSON Server v1 entrega metadatos de paginación junto con la propiedad `data`. Sin paginación, la consulta normalmente devuelve un arreglo. Los servicios adaptan esa respuesta; el historial global aplica sus filtros y paginación en el frontend.

## Guía de marca

### Identidad visual

La interfaz utiliza una estética minimalista de alto contraste, con componentes de geometría rectangular, jerarquía tipográfica definida, una barra lateral en escritorio y navegación desplegable en dispositivos móviles.

### Paleta de colores

| Rol | Variable CSS | Clase de Tailwind | Claro | Oscuro |
| --- | --- | --- | --- | --- |
| Fondo | `--color-fondo` | `bg-fondo` | `#F3F2F2` | `#181615` |
| Superficie | `--color-superficie` | `bg-superficie` | `#EAE9E9` | `#262423` |
| Texto principal | `--color-tinta` | `text-tinta` | `#201E1D` | `#EDEBEA` |
| Acento | `--color-acento` | `bg-acento` | `#EC3013` | `#F0442A` |
| Acento hover | `--color-acento-600` | `hover:bg-acento-600` | `#DD2B0F` | `#FF5A41` |
| Texto de acento | `--color-acento-700` | `text-acento-700` | `#AE1800` | `#FF826E` |
| Bordes neutros | `--color-neutro-300` | `border-neutro-300` | `#D7D3D3` | `#3E3C3B` |
| Texto secundario | `--color-neutro-700` | `text-neutro-700` | `#605D5D` | `#AFABAA` |

Los ingresos y egresos se distinguen mediante colores, signos y etiquetas; el color no es su único indicador.

### Tipografía y logotipo

- **Fuente principal:** Archivo, disponible a través de Google Fonts, con pesos 400, 500, 600, 700 y 800. `system-ui` y `sans-serif` se utilizan como alternativas.
- **Jerarquía:** títulos y botones destacados en negrita; etiquetas, saldos y detalles con diferentes tamaños y pesos según su relevancia.
- **Logotipo de interfaz:** un cuadrado de acento rojo junto al nombre REVOLUT, construido con la clase `.marca` y el pseudoelemento `::before`. Es un tratamiento visual del prototipo, no un archivo oficial de logotipo. En el encabezado de registro permanece la denominación RUTA de la maquetación inicial, que conviene unificar antes de la entrega.
- **Componentes comunes:** `.btn-primario`, `.btn-secundario`, `.campo-control`, `.campo-error`, `.sidebar` y `.nav-enlace`.

### Integración con Tailwind

Las variables de diseño viven en `src/styles/app.css` como canales RGB. `tailwind.config.js` las convierte en colores con soporte de opacidad. Por ejemplo, `bg-fondo`, `text-tinta`, `bg-acento` y `border-tinta/40` utilizan los tokens de marca en lugar de repetir valores hexadecimales en cada página.

El modo oscuro se activa mediante la clase `dark` en el elemento `html`. Las variables cambian de valor sin necesidad de duplicar las vistas. La preferencia se guarda en `localStorage` y se utiliza el tema del sistema cuando no existe una preferencia guardada.

## Decisiones técnicas

### Arquitectura modular y vistas independientes

- Cada vista cuenta con su archivo HTML y carga módulos JavaScript mediante `type="module"`. Se utilizan imports y exports para reutilizar funcionalidades.
- La lógica de interfaz se agrupa por funcionalidad. Todas las peticiones HTTP están centralizadas en `src/services/` y la URL del backend se define exclusivamente en `src/services/config.js`. Los módulos de registro y perfil consumen los servicios sin realizar peticiones directas.
- Los IDs descriptivos y atributos `data-field`, `data-action` y `data-tab` permiten conectar el JavaScript al DOM sin depender de clases de presentación.
- Se utilizan `fetch`, promesas, `async/await` y manejo de errores para comunicarse con la API y actualizar las vistas.

### Sesión y permisos

- La sesión almacena el ID del usuario en `localStorage`, bajo la clave `perplexitybank.usuarioId`, y no guarda la contraseña.
- Las vistas privadas comprueban que el usuario exista y no esté bloqueado. El panel administrativo verifica además el rol `admin`.
- Cada registro nuevo recibe el rol `cliente` y el estado activo. El cambio de roles se reserva al flujo administrativo de la aplicación.
- La contraseña se transforma con PBKDF2-SHA-256, 600.000 iteraciones y una sal aleatoria de 16 bytes mediante Web Crypto API. El inicio de sesión compara el hash derivado con el almacenado.

### Consistencia de operaciones

- Los movimientos se asocian a una cuenta mediante `accountId` y guardan el saldo posterior (`balanceAfter`).
- Se validan cuentas activas, montos y saldo disponible antes de los débitos. Las transferencias registran dos movimientos para representar ambos lados de la operación.
- Los servicios de operaciones coordinan las actualizaciones de saldo y los registros de movimientos. JSON Server no proporciona transacciones bancarias atómicas, por lo que no garantiza consistencia ante concurrencia o interrupciones de red.
- Se emplea `Intl.NumberFormat` con configuración colombiana para presentar la moneda.

### Diseño y experiencia de usuario

- Diseño responsive mediante Tailwind, Flexbox, Grid y componentes CSS; barra lateral fija en escritorio y menú desplegable en pantallas pequeñas.
- SweetAlert2 para confirmar acciones sensibles y comunicar su resultado.
- Formularios con etiquetas, estados de validación, foco visible, atributos ARIA y manejo de elementos con `hidden`.
- Exportación CSV en el navegador mediante `Blob`, incluyendo todos los movimientos del filtro aplicado, no solo los de la página visible.
- Los simuladores tienen fines educativos: sus tasas son valores de referencia definidos en el código y no representan ofertas financieras reales.

### Límites del prototipo

JSON Server es una API simulada sin un sistema real de autenticación o autorización del lado del servidor. Las restricciones de acceso y rol se aplican en el frontend; una petición directa a la API podría omitirlas. Los hashes de contraseña tampoco deben exponerse en una API de producción. No se debe publicar esta base con información real ni utilizar la aplicación para operaciones financieras reales.

## Cambiar de backend

La dirección de la API se encuentra centralizada en
`src/services/config.js`.

Para conectar otro backend, basta con modificar la constante:

```js
export const API_URL = "https://api.ejemplo.com";
```

Las peticiones HTTP están centralizadas en `src/services/`.
Los módulos de interfaz consumen las funciones de estos servicios
sin realizar peticiones directamente.

El nuevo backend debe conservar el contrato de endpoints y datos,
o deberán adaptarse los servicios correspondientes.

## Trabajo colaborativo

El equipo utilizó un repositorio dentro de la organización de GitHub **PerplexityRiwi** y un proyecto de Jira con la clave `PERP`. Las épicas representan los módulos de la banca y las historias de usuario organizan la implementación y el seguimiento por sprint.

### Flujo de ramas

```text
main         ← versión estable / entrega
  ↑
develop      ← integración del equipo
  ↑
feature/*    ← funcionalidades por historia de usuario
fix/*        ← correcciones
```

Ejemplo de trabajo de una historia:

```bash
git switch develop
git pull --ff-only origin develop
git switch -c feature/PERP-23-listado-cuentas

# Implementar y probar los cambios de la historia.
git add src/modules/cuentas/listado.js
git commit -m "feat(PERP-23): mostrar listado de cuentas del usuario"
git push -u origin feature/PERP-23-listado-cuentas
```

El pull request de cada funcionalidad se dirige a `develop`. Tras la integración y revisión de la entrega, se abre el pull request desde `develop` hacia `main`. Se utilizan identificadores de Jira en ramas, commits y pull requests para facilitar la trazabilidad cuando la integración GitHub–Jira está configurada.

**Enlace del proyecto en Jira:** [PerplexityRiwi — PERP](https://perplexityriwi.atlassian.net/jira/software/projects/PERP/summary). Verificar que el evaluador tenga acceso al proyecto.

## Pruebas funcionales

La siguiente lista permite reproducir los flujos principales antes de entregar o después de modificar la aplicación. Los resultados son los comportamientos esperados; no sustituye una ejecución de pruebas sobre la versión final.

| Módulo | Acción | Resultado esperado |
| --- | --- | --- |
| M1 | Registrar un adulto con datos ficticios únicos. | Usuario creado con rol `cliente` y contraseña derivada. |
| M1 | Intentar registrar un menor o repetir documento, correo o teléfono. | Advertencia y registro rechazado. |
| M1 | Iniciar sesión con una contraseña incorrecta. | Error y permanencia en login. |
| M1 | Iniciar sesión, recargar una vista privada y cerrar sesión. | Sesión persistente; confirmación y redirección al finalizar. |
| M1 | Abrir una vista privada sin sesión. | Redirección a `index.html`. |
| M2 | Entrar como cliente 1 o cliente 2 con los datos semilla. | Saludo, tarjetas y hasta cinco últimos movimientos; saldo activo de $1.430.000 para el cliente 1 y $550.000 para el cliente 2. |
| M3 | Abrir una cuenta y consultar el detalle de otra. | Número generado automáticamente; máximo cinco movimientos visibles en el detalle. |
| M3/M4 | Bloquear una cuenta e intentar operar con ella. | Operación impedida hasta desbloquear la cuenta. |
| M4 | Depositar $10.000 en `00010001`. | Saldo incrementado y transacción de depósito registrada. |
| M4 | Retirar un monto superior al saldo. | Operación rechazada, sin afectar el saldo. |
| M4 | Transferir entre cuentas propias o a un tercero. | Débito y crédito correctos, movimientos registrados en ambas cuentas. |
| M5 | Aplicar filtros y cambiar de página. | Solo movimientos correspondientes al filtro, diez por página como máximo. |
| M6 | Editar datos personales y cambiar la contraseña. | Datos actualizados; documento no editable; validación de contraseña actual. |
| Opcional | Pagar un servicio. | Débito en la cuenta y movimiento `pago_servicio` en el historial. |
| Opcional | Aportar a una meta y retirar fondos. | Progreso, saldo de cuenta y movimientos actualizados. |
| Opcional | Calcular un crédito o CDT. | Resultados de simulación visibles, sin crear movimientos en la base de datos. |
| Opcional | Filtrar el historial, consultar las gráficas y exportar a CSV. | Visualización de ingresos/egresos y CSV con movimientos filtrados. |
| Opcional | Acceder a `admin.html` como cliente. | Acceso denegado y redirección al dashboard. |
| Opcional | Entrar como administrador, bloquear a otro usuario y consultar el historial global. | Estado actualizado; usuario bloqueado sin acceso; filtros y paginación activos. |
| Opcional | Activar el modo oscuro, navegar y recargar. | Preferencia conservada entre las vistas. |

Al terminar, revisar la API y restaurar los datos de demostración si las pruebas modificaron saldos, usuarios o movimientos.

## Capturas y evidencias

### Capturas de la aplicación

Pendientes de tomar y añadir al repositorio. Se recomienda crear `docs/capturas/` y guardar allí imágenes de las funciones principales con datos de demostración.

| Captura requerida | Archivo propuesto |
| --- | --- |
| Inicio de sesión y registro | `docs/capturas/login.png` y `docs/capturas/registro.png` |
| Validación de mayoría de edad | `docs/capturas/registro-menor.png` |
| Dashboard | `docs/capturas/dashboard.png` |
| Cuentas y estados | `docs/capturas/cuentas.png` |
| Operaciones y comprobante | `docs/capturas/operaciones.png` |
| Historial y gráficas | `docs/capturas/historial.png` |
| Perfil | `docs/capturas/perfil.png` |
| Metas y simuladores | `docs/capturas/metas-ahorro.png` y `docs/capturas/simuladores.png` |
| Panel de administración | `docs/capturas/admin.png` |
| Adaptación móvil y modo oscuro | `docs/capturas/modo-oscuro-movil.png` |

<!-- Cuando existan las imágenes, insertar las capturas debajo de esta tabla. Ejemplo:
![Dashboard de PerplexityBank](docs/capturas/dashboard.png)
-->

### Evidencias de Jira

El enunciado requiere una captura del tablero al cierre de cada uno de los tres sprints. Pendientes de incorporar:

- Sprint 1: `docs/jira/sprint-1.png`.
- Sprint 2: `docs/jira/sprint-2.png`.
- Sprint 3: `docs/jira/sprint-3.png`.

### Video y retrospectiva

- **Video de demostración (5–8 minutos):** pendiente de agregar enlace. Debe mostrar los principales flujos de la aplicación y un recorrido breve por Jira.
- **Retrospectiva:** pendiente de completar el documento del equipo con lo que salió bien, lo que salió mal y las mejoras propuestas.

## Entregables

| ID | Entregable | Estado de preparación |
| --- | --- | --- |
| E1 | Repositorio en GitHub | Repositorio e historial disponibles; verificar acceso para el evaluador y versión de entrega en `main`. |
| E2 | README.md | Documentación funcional, guía de instalación, estructura y modelo de datos preparados; completar capturas y enlaces pendientes. |
| E3 | Datos semilla (`db.json`) | Cumplido: 3 usuarios, 5 cuentas y 32 transacciones. |
| E4 | Aplicación funcional | Módulos obligatorios implementados; ejecutar revisión final de los flujos. |
| E5 | Guía de marca | Incluida en este README. |
| E6 | Proyecto en Jira | [Proyecto PERP](https://perplexityriwi.atlassian.net/jira/software/projects/PERP/summary) enlazado; verificar acceso docente. |
| E7 | Capturas de Jira | Pendiente: tres capturas de cierre de sprint. |
| E8 | Video demo | Pendiente de enlace y comprobación de duración. |
| E9 | Retrospectiva | Pendiente de adjuntar las conclusiones del equipo. |

---

**PerplexityRiwi · Proyecto académico de desarrollo web · 2026**
