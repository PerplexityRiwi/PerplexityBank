# RUTA - Banca en linea (prototipo academico)

Prototipo de banca en linea hecho con HTML, Tailwind CSS y JavaScript con ES Modules. **Uso academico: todos los datos son ficticios.** No es el sitio de ninguna entidad.

> Estado: **Etapa 1** (base visual, login y registro). La logica en JS se conecta en una fase posterior.

## Requisitos

- Node.js 18 o superior y npm.

## Instalacion y ejecucion

```bash
npm install
npm run build:css      # genera assets/css/app.css
```

Mientras se editan HTML o estilos, dejar corriendo:

```bash
npm run dev:css
```

Abrir el proyecto con un servidor local (los ES Modules no funcionan con `file://`):

```bash
python3 -m http.server 5500
# luego abrir http://localhost:5500
```

Tambien sirve la extension Live Server de VS Code.

## Estructura

```
banca-web/
├── index.html                       # Login
├── pages/
│   ├── registro.html                # M1
│   ├── cuentas.html                 # M3
│   ├── dashboard.html               # M2
│   ├── operaciones.html             # M4
│   ├── historial.html               # M5
│   └── perfil.html                  # M6
├── src/
│   ├── styles/
│   │   └── app.css                  # Entrada de Tailwind y CSS de marca
│   ├── modules/                     # JS que el equipo anadira por epica
│   │   ├── auth/
│   │   ├── cuentas/
│   │   ├── dashboard/
│   │   ├── operaciones/
│   │   ├── historial/
│   │   └── perfil/
│   ├── services/                    # Futuras consultas a JSON Server
│   └── shared/                      # Sesion, formatos y alertas reutilizables
├── assets/
│   ├── css/
│   │   └── app.css                  # CSS generado que enlazan los HTML
│   └── img/                         # Recursos visuales usados en el diseno
├── docs/
│   └── mapa-de-vistas.md            # Historia -> vista -> archivo -> selectores JS
├── db.json                          # Datos de la API simulada al integrarla
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

`assets/css/app.css` no se sube al repositorio: cada integrante lo genera con `npm run build:css`.

## Guia de marca

| Rol | Variable CSS | Clase Tailwind | Valor |
|---|---|---|---|
| Fondo | `--color-fondo` | `bg-fondo` | #f3f2f2 |
| Superficie (campos, paneles) | `--color-superficie` | `bg-superficie` | #eae9e9 |
| Texto y fondo oscuro | `--color-tinta` | `text-tinta`, `bg-tinta` | #201e1d |
| Acento (rojo de marca) | `--color-acento` | `bg-acento` | #ec3013 |
| Acento hover | `--color-acento-600` | `bg-acento-600` | #dd2b0f |
| Texto rojo sobre claro | `--color-acento-700` | `text-acento-700` | #ae1800 |
| Texto rojo sobre oscuro | `--color-acento-400` | `text-acento-400` | #ff9783 |
| Texto secundario | `--color-neutro-700` | `text-neutro-700` | #605d5d |
| Divisores | -- | `border-tinta/40` | tinta al 40 % |

- **Tipografia:** Archivo (Google Fonts), 400 a 800. Titulos en 800 con interletrado negativo.
- **Logo:** cuadro rojo + "RUTA" (clase `.marca`).
- **Estilo:** sin esquinas redondeadas, divisores de 2 px, etiquetas de boton alineadas a la izquierda.
- **Como se aplico en Tailwind:** los colores viven como variables en `src/styles/app.css` y `tailwind.config.js` las expone como clases. Para cambiar la marca se edita solo la variable.
- **Accesibilidad del rojo:** con texto claro, el rojo de marca da 3,76:1. Por eso los botones primarios usan texto de 19 px en negrita (texto grande) y los textos pequenos en rojo usan `acento-700`.

## Librerias

| Libreria | Version | Uso |
|---|---|---|
| Tailwind CSS | 3.4.19 (fijada) | Sistema de estilos |
| Animate.css | 4.1.1 (CDN) | Animaciones de entrada y avisos. Respeta "movimiento reducido". |
| SweetAlert2 | se anadira con la logica | Confirmaciones, errores y exito |
| JSON Server | se fijara en la fase de JS | API simulada |

## Decisiones tecnicas

- **Tailwind 3 con `tailwind.config.js`**, como recomienda el enunciado (seccion 9).
- **Un solo HTML por vista**, adaptable de 360 px a escritorio (mobile first).
- **Registro por pasos sin JS para navegar:** el paso visible depende del hash de la URL (`#paso-2`), asi el boton "atras" del navegador funciona y JS solo cambia el hash.
