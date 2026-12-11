# Mapa de vistas

Convencion: IDs en espanol, sin tildes y en kebab-case; `data-action` para acciones, `data-field` para valores que JS escribe, `data-paso` para el numero de paso. Los selectores no dependen de clases de Tailwind.

Para mostrar u ocultar bloques se usa la propiedad `hidden` (`elemento.hidden = false`). El CSS garantiza que `hidden` gane a clases como `grid` o `flex`.

Los formularios llevan `novalidate`: la validacion la hace JS y escribe el mensaje en el `<p id="...-error">` del campo, quita su `hidden` y marca el control con `aria-invalid="true"`.

---

## index.html · Iniciar sesion (PERP-13, PERP-14)

| Selector | Evento / dato | Finalidad |
|---|---|---|
| `#form-login` | `submit` | Validar contra JSON Server y guardar la sesion (PERP-14). Si falla, error con SweetAlert2. |
| `#login-correo`, `#login-contrasena` | valor | Credenciales. |
| `#login-correo-error`, `#login-contrasena-error` | texto | Mensaje de campo vacio o formato invalido. |
| `#login-enviar` | `disabled` | Desactivar mientras se espera la respuesta. |
| `[data-action="alternar-contrasena"]` | `click` | Cambiar `type` del input indicado en `aria-controls` entre `password` y `text`; actualizar `aria-pressed` y el texto (Mostrar / Ocultar). |

Al registrarse con exito, el registro redirige aqui: el login puede leer un indicador (por ejemplo `?registro=ok`) para mostrar el mensaje de exito con SweetAlert2.

## pages/registro.html · Registro (PERP-11, PERP-12)

El paso visible lo decide la URL: `#paso-1` ... `#paso-4` (sin hash se ve el paso 1). El indicador superior y el contador movil se actualizan solos con CSS. Para avanzar, JS valida el paso actual y hace `location.hash = '#paso-2'`. Los enlaces "Atras" ya funcionan.

| Selector | Evento / dato | Finalidad |
|---|---|---|
| `#form-registro` | `submit` | Ultimo paso. Validar todo, **calcular la edad antes de guardar** y, solo si es mayor de edad y el correo y el documento no existen, crear el usuario y redirigir al login. |
| `[data-action="paso-siguiente"]` | `click`, `data-paso` | Validar los campos del paso indicado y pasar al siguiente. |
| `window` | `hashchange` | Evitar saltar a un paso posterior sin haber validado los anteriores. |
| `#registro-nombre`, `#registro-documento` | valor | Paso 1. |
| `#registro-fecha-nacimiento` | `input` / `change` | Paso 2. Calcular la edad con dia y mes. JS debe fijar `max` con la fecha de hoy. |
| `#registro-correo`, `#registro-telefono` | valor | Paso 3. |
| `#registro-contrasena` | valor | Paso 4. |
| `#registro-*-error` | texto | Un mensaje por campo. |
| `#registro-edad-ok` | `hidden` + `[data-field="edad"]` | Mayor de edad: "Puedes continuar". |
| `#registro-edad-menor` | `hidden` + `[data-field="edad"]`, `[data-field="fecha-mayoria"]` | Menor de edad: aviso de la oficina mas cercana. |
| `#registro-edad-futura` | `hidden` | Fecha futura. |
| `[data-action="alternar-contrasena"]` | `click` | Igual que en el login. |
| `#registro-resumen [data-field]` | texto | Panel "Tus datos" (solo escritorio): `nombre`, `documento`, `fecha-nacimiento`, `contacto`. |

Mensaje de SweetAlert2 para el menor (enunciado M1): titulo "Acercate a la oficina mas cercana", texto que indique que no se creo la cuenta y que en la oficina recibira asesoria.

Casos que la maquetacion ya contempla: cumple 18 hoy (mayor), cumple 18 manana (menor), fecha futura.

## Paginas privadas (PERP-16)

Las paginas `dashboard.html`, `cuentas.html`, `operaciones.html`, `historial.html` y `perfil.html` deben iniciar con el cuerpo oculto para no mostrar contenido antes de comprobar la sesion. Al final del `body`, cada una carga el guard compartido:

```html
<body hidden>
  <!-- Contenido de la vista privada -->
  <script type="module" src="../src/modules/auth/proteger-ruta.js"></script>
</body>
```

El modulo consulta la sesion con `obtenerSesion()`. Si falta o no se puede leer, reemplaza la pagina actual por `../index.html`; si existe, muestra el cuerpo. `index.html` no debe cargar este guard.

## Aun sin vista (etapas siguientes)

- **Sesion y proteccion de rutas (PERP-14, PERP-16):** PERP-14 guarda el ID del usuario; PERP-16 protege cada pagina interna con el modulo compartido descrito arriba.
- **Cierre de sesion con confirmacion (PERP-17):** boton con `data-action="cerrar-sesion"` en la navegacion privada (Etapa 2) y en Perfil > Sesion (Etapa 6); confirmacion con SweetAlert2 y borrado de la sesion.
