# 🎮 AkumaTech – Tienda Gamer (Frontend)

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952B3?style=for-the-badge&logo=bootstrap&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-3.2-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2023-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

Aplicación web (SPA) de la tienda online **AkumaTech**, desarrollada con **React + Vite** para la asignatura **DSY1104 – Desarrollo Fullstack II** de Duoc UC. Consume la API REST del backend en Spring Boot mediante `fetch` y maneja la sesión con JWT.

## ✨ Características

- **Catálogo**: 14 productos cargados desde `GET /api/products` (con catálogo local de respaldo si el backend no responde).
- **Carrito de compras**: agregar, aumentar/disminuir cantidades, eliminar y vaciar; se conserva en `localStorage`.
- **Códigos de descuento**: `AKUMA10` (10%), `BIENVENIDO15` (15%), `GAMER30` (30%), `DESCUENTO5` (5%), `CYBERAKUMA40` (40%).
- **Envíos**: estándar (gratis), express ($4.990) y Same Day ($9.990).
- **Registro e inicio de sesión** contra la API, con contraseñas cifradas (BCrypt) y token **JWT**.
- **Sesión persistente**: al recargar la página se valida la expiración del token y se renueva con `POST /api/auth/refresh`; si la API responde 401 se cierra la sesión.
- **Pedidos**: pago con cálculo en el servidor, número de pedido, historial "Mis Pedidos" y botón "Volver a comprar".
- **Panel de administración**: estadísticas, CRUD de productos y gestión (desactivación) de usuarios.
- **Control de acceso por rol**: las páginas de administración muestran "Acceso restringido" a los clientes; el backend además responde 403.
- **Diseño responsivo con Bootstrap 5** (grilla `container`/`row`/`col-*`, navbar con menú colapsable, formularios, botones y tablas) complementado con CSS propio.
- **Validación de formularios en JS**: nombre, RUT (módulo 11), correo con dominios permitidos, contraseña y confirmación, teléfono; mensajes de error junto a cada campo.

## 🛠️ Tecnologías

| Tecnología | Uso |
|---|---|
| React 19 | Componentes funcionales y hooks |
| Vite 8 | Servidor de desarrollo y build |
| Bootstrap 5.3 | Grilla responsiva, navbar, formularios, botones y tablas |
| CSS3 | Estilos propios de la tienda |
| React Context API | Estado global de sesión y carrito |
| LocalStorage | Persistencia de sesión, token y carrito |
| Fetch API | Comunicación REST con el backend |
| Vitest + Testing Library | Pruebas unitarias y de componentes |
| jest-axe | Prueba automática de accesibilidad |
| ESLint | Análisis estático |

## 🏗️ Arquitectura

```mermaid
flowchart LR
    subgraph Browser["Navegador"]
        UI["Pages<br/>Inicio · Login · Registro · Carrito<br/>MisPedidos · Admin · AdminProductos · AdminUsuarios"]
        Comp["Components<br/>Header · Footer · Carrusel · ProductoCard"]
        Ctx["Context<br/>SesionContext · CarritoContext"]
        Util["utils<br/>api.js (fetch + Bearer) · validaciones.js · storage.js"]
        LS[("localStorage<br/>sesionActiva · akuma_token · carrito")]
        UI --> Ctx
        Comp --> Ctx
        Ctx --> Util
        Ctx --> LS
    end

    subgraph Backend["Backend Spring Boot (localhost:7778)"]
        API["API REST /api<br/>auth · products · orders"]
        DB[("PostgreSQL")]
        API --> DB
    end

    Util -->|"HTTP/JSON + Authorization: Bearer"| API
    API -.->|"401 → evento akuma:sesion-expirada"| Ctx
```

Flujo de una petición protegida: la página llama a una función del contexto → `apiFetch()` agrega `Authorization: Bearer <token>` → la API valida el JWT y el rol → si responde 401 se dispara el evento `akuma:sesion-expirada` y `SesionContext` cierra la sesión.

## 📁 Estructura del proyecto

```
AkumaTech_Frontend/
├── docs/capturas/          Capturas de la aplicación
├── public/img/             Imágenes estáticas (carrusel, video del logo)
├── src/
│   ├── assets/img/         Imágenes de productos importadas por Vite
│   ├── components/         Header, Footer, Carrusel, ProductoCard
│   ├── context/            SesionContext, CarritoContext
│   ├── data/               Catálogo inicial, códigos de descuento y envíos
│   ├── pages/              Inicio, Login, Registro, Carrito, MisPedidos, Admin*
│   ├── tests/              14 archivos de pruebas (159 tests)
│   ├── utils/              api.js, validaciones.js, storage.js
│   ├── App.jsx             Navegación entre páginas y providers
│   ├── App.css / index.css Estilos
│   ├── main.jsx            Punto de entrada
│   └── setupTests.js       Configuración de Vitest (localStorage y fetch simulados)
├── index.html              HTML5 + Bootstrap 5.3 (CDN con SRI)
├── vite.config.js          Configuración de Vite y cobertura
└── package.json
```

## ⚙️ Requisitos y ejecución

- Node.js 20+ y npm.
- Backend en ejecución (ver repositorio [AkumaTech_Backend](https://github.com/rogodoyr/AkumaTech_Backend)) en `http://localhost:7778`.

```bash
npm install
npm run dev
```

Abrir http://localhost:5173. Si el backend no está activo, la tienda muestra el catálogo local y avisa que no hay conexión al intentar iniciar sesión, registrarse o pagar.

### Variables de entorno

Copiar `.env.example` a `.env` (opcional):

| Variable | Valor por defecto | Descripción |
|---|---|---|
| `VITE_API_URL` | `http://localhost:7778/api` | URL base de la API REST |

### Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilación de producción (`dist/`) |
| `npm run preview` | Vista previa del build |
| `npm test` | Ejecuta las 159 pruebas |
| `npm run test:watch` | Pruebas en modo observación |
| `npm run test:coverage` | Pruebas + reporte de cobertura |
| `npm run lint` | ESLint |

## 🔐 Roles y permisos

| Acción | Visitante | Cliente | Administrador |
|---|---|---|---|
| Ver catálogo y usar carrito | ✅ | ✅ | ✅ |
| Registrarse / iniciar sesión | ✅ | — | — |
| Pagar y ver "Mis Pedidos" | ❌ | ✅ | ✅ |
| Panel Admin, CRUD de productos, gestión de usuarios | ❌ | ❌ | ✅ |

El rol se recibe del backend al iniciar sesión (`rol: "admin" | "usuario"`) y el servidor vuelve a validarlo en cada petición; aunque se manipule el frontend, un cliente recibe 403 en las rutas de administrador.

## 🔗 Endpoints consumidos

| Función del frontend | Endpoint | Acceso |
|---|---|---|
| Registro | `POST /api/auth/register` | Público |
| Inicio de sesión | `POST /api/auth/login` | Público |
| Renovar token al recargar | `POST /api/auth/refresh` | Autenticado |
| Listar usuarios | `GET /api/auth/users` | ADMIN |
| Desactivar usuario | `DELETE /api/auth/delete/{email}` | ADMIN |
| Catálogo | `GET /api/products` | Público |
| Crear / editar / eliminar producto | `POST` · `PUT` · `DELETE /api/products/{id}` | ADMIN |
| Crear pedido | `POST /api/orders` | Autenticado |
| Mis pedidos | `GET /api/orders/mine` | Autenticado |

## 🧪 Pruebas y cobertura

```bash
npm test
npm run test:coverage
```

- **159 pruebas** en 14 archivos, todas aprobadas.
- Cobertura: **96,21% sentencias · 91,04% ramas · 95,27% funciones · 96,21% líneas** (umbrales configurados en `vite.config.js`: 90/85/85/90).
- Pruebas de accesibilidad con `jest-axe`.
- Las pruebas simulan la API con un backend falso en memoria (`src/tests/helpers.js`) y reemplazan `fetch` para no depender de la red.

## 📸 Capturas

| Inicio | Catálogo |
|---|---|
| ![Inicio](docs/capturas/inicio.png) | ![Catálogo](docs/capturas/catalogo.png) |

| Carrito con descuento | Panel de administración |
|---|---|
| ![Carrito](docs/capturas/carrito.png) | ![Panel Admin](docs/capturas/panel-admin.png) |

## 🔗 Repositorio relacionado

- Backend (API REST Spring Boot + PostgreSQL): https://github.com/rogodoyr/AkumaTech_Backend

## 👥 Equipo

**Integrantes:** Axel Brogi · Rodrigo Godoy  
**Asignatura:** DSY1104 – Desarrollo Fullstack II  
**Institución:** Duoc UC  
**Evaluación:** Evaluación Final Transversal (EFT)
