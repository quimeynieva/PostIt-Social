# 📌 Red Social «PostIt» — TP2 Programación IV (UTN Avellaneda)

Proyecto integral para la materia Programación IV (Segundo Parcial - TP2) desarrollado con **NestJS** en el backend, **MongoDB (Mongoose)** en la base de datos y **Angular** (standalone components, Signals, control de flujo moderno `@if`/`@else`/`@for`) en el frontend.

---

## 🎨 Identidad visual «PostIt»
- **Estética pastel y colorida:** Simula un tablero o pared interactiva donde cada elemento es una nota adhesiva "Post-It" en tonos pasteles (amarillo, rosa, verde, celeste, naranja) con bordes suaves, sombras orgánicas y cinta adhesiva superior.
- **Tipografía manuscrita legible:** Tipografía Google Fonts `Patrick Hand` combinada con `Plus Jakarta Sans`.
- **Cero emojis:** Todos los iconos de la interfaz son gráficos vectoriales SVG puros.
- **Textos en español en *sentence case*:** Estricto cumplimiento tipográfico y ortográfico en minúsculas y mayúsculas naturales.
- **Sin alertas nativas:** Diálogos implementados exclusivamente mediante modales personalizados integrados.

---

## 📁 Estructura del proyecto

```text
/ (Raíz del proyecto - Backend en NestJS)
├── src/
│   ├── modules/
│   │   ├── auth/            # Módulo de autenticación (JWT, bcrypt, DTOs, Guards)
│   │   ├── users/           # Módulo de usuarios (Esquema Mongoose, servicios)
│   │   └── posts/           # Módulo de publicaciones (Preparado para Sprint 2)
│   ├── app.module.ts
│   └── main.ts
├── uploads/                 # Almacenamiento local de fotos de perfil y archivos estáticos
├── .env                     # Variables de entorno (PORT, MONGODB_URI, JWT_SECRET)
├── package.json
└── frontend/                # Aplicación cliente en Angular
    ├── src/
    │   ├── app/
    │   │   ├── core/        # Modelos, AuthService, ThemeService, Interceptors, Guards
    │   │   ├── shared/      # NavbarComponent, ModalComponent
    │   │   ├── features/
    │   │   │   ├── auth/    # LoginComponent, RegisterComponent, LoadingComponent
    │   │   │   ├── posts/   # PostsComponent (Cascarón base Sprint 1)
    │   │   │   └── profile/ # ProfileComponent (Cascarón base Sprint 1)
    │   │   ├── app.component.ts
    │   │   ├── app.config.ts
    │   │   └── app.routes.ts
    │   ├── public/          # Favicon SVG personalizado estilo Post-It
    │   ├── index.html
    │   └── styles.css       # Tokens de color pastel y tema en CSS puro
    ├── angular.json
    └── package.json
```

---

## 🚀 Requisitos e instalación

### 1. Requisitos previos
- **Node.js** (v20 o superior recomendado).
- **MongoDB** corriendo localmente en el puerto 27017 o una base de datos en MongoDB Atlas.

### 2. Configurar la base de datos
Edita o crea el archivo `.env` en la raíz del proyecto:
```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/postit_db
JWT_SECRET=postit_secret_key_tp2_prog4_2026
JWT_EXPIRES_IN=15m
```
*(Si utilizas MongoDB Atlas, reemplaza `MONGODB_URI` con tu cadena de conexión `mongodb+srv://...`)*.

### 3. Iniciar el Backend (NestJS)
Desde la raíz del proyecto:
```bash
npm run start:dev
```
El servidor backend se ejecutará en: `http://localhost:3000`

### 4. Iniciar el Frontend (Angular)
Desde la carpeta `/frontend`:
```bash
cd frontend
npm start
```
La aplicación cliente se ejecutará en: `http://localhost:4200`

---

## 📋 Alcance implementado: Sprint #1, Sprint #2 y Sprint #3

### Sprint 1:
- **Autenticación y Usuarios:** Login y registro en NestJS con bcrypt, JWT de 15 minutos, Guards y DTOs con validaciones estrictas.
- **Frontend Base:** Standalone components, Signals, Reactive Forms, enrutamiento con redirección `/` -> `/login`, `NavbarComponent` con logo PostIt y switch de tema, favicon propio en SVG y `ModalComponent` reutilizable.

### Sprint 2 (Publicaciones, Me gusta y Perfil):
- **Backend (NestJS + MongoDB):**
  - Esquema `PostSchema` con `title`, `content`, `imageUrl`, `author`, `likes` (máximo uno por usuario) e `isDeleted` (baja lógica).
  - `POST /posts`: Creación de notas adhesivas con subida multipart de fotos a `/uploads`.
  - `GET /posts`: Listado paginado (`limit`, `offset`, `page`), ordenable por `'recent'` o `'likes'`, y filtrable por autor (`authorId`).
  - `DELETE /posts/:id`: Baja lógica (`isDeleted = true`) restringida al autor original o administradores.
  - `POST /posts/:id/like` y `DELETE /posts/:id/like`: Gestión atómica de likes con `$addToSet` y `$pull`.
  - `GET /posts/user/:authorId`: Consulta exclusiva de las últimas 3 notas del usuario para la vista de perfil.
- **Frontend (Angular):**
  - **Actualización de Logo:** Logotipo "PostIt" con la sílaba "It" resaltada en color acento pastel vibrante (`Post<span class="brand-it">It</span>`).
  - **Feed del Tablero (`PostsComponent`):** Pared de notas adhesivas en colores pasteles variados con cinta decorativa, selector para ordenar por «Más recientes» / «Más me gusta», formulario colapsable para pegar una nueva nota con previsualización de imagen y paginación tradicional (Anterior / Siguiente).
  - **Tarjeta individual (`PostCardComponent`):** Nota pastel con avatar, fecha, menú de opciones (tres puntos SVG) con botón de eliminación protegido por confirmación mediante `ModalComponent` (cero `confirm()` nativo), cuerpo en tipografía manuscrita, imagen enmarcada y botón de corazón SVG interactivo con contador en tiempo real.
  - **Vista «Mi perfil» (`ProfileComponent`):** Tarjeta de autor con avatar grande, biografía, fecha de nacimiento, rol y cuadrícula CSS Grid de hasta 3 columnas mostrando exactamente sus últimas 3 notas publicadas.

### Sprint 3 (Comentarios, Control de Sesión y JWT):
- **Backend (NestJS + MongoDB):**
  - Esquema `CommentSchema` con referencia a `Post` y `User`, campo `isEdited` y timestamps automáticos.
  - `GET /posts/:postId/comments`: Listado paginado de comentarios ordenados con los más recientes primero (`{ createdAt: -1 }`).
  - `POST /posts/:postId/comments`: Creación de comentarios asociados a la publicación y autor autenticado.
  - `PUT /comments/:commentId`: Edición de comentarios exclusiva para el autor original, marcando `isEdited: true`.
  - Rutas de sesión JWT: `POST /auth/authorize` para validar sesión por header (retorna 401 si expiró o es inválido) y `POST /auth/refresh` para extender la sesión por 15 minutos más.
- **Frontend (Angular):**
  - **Detalle de Publicación (`/posts/:id`):** Vista en grande de la nota adhesiva ocupando el centro visual con botón «Volver al tablero», botón interactivo de corazón y contador de likes.
  - **Comentarios en formato Post-it pequeño:** Lista ordenada con aspecto de pequeñas notas adhesivas apiladas debajo de la nota principal, con avatar, fecha y marca `(Editado)`.
  - **Paginación «Cargar más»:** Botón «Cargar más comentarios» que anexa comentarios subsiguientes sin borrar los anteriores.
  - **Edición en vivo:** Edición inline para comentarios propios con botones «Guardar cambios» y «Cancelar».
  - **Control de sesión:** Servicio `SessionService` con temporizador de 10 minutos que despliega un modal automático avisando que quedan 5 minutos antes de expirar el JWT, con opción de renovarlo vía `/auth/refresh` y redirección inmediata a `/login` ante respuestas 401.

### Sprint 4 (Administración, Estadísticas, PWA, Pipes y Directivas):
- **Backend (NestJS + MongoDB):**
  - **`AdminGuard`:** Guard estricto que valida el rol `'administrador'` del payload JWT (retorna `403 Forbidden` si no posee dicho rol).
  - **Módulo de Usuarios (`/users`):**
    - `GET /users`: Listado completo de usuarios sin hashes de contraseña.
    - `POST /users`: Alta de usuarios con rol asignable (`usuario` o `administrador`) y subida de avatar a Cloudinary.
    - `DELETE /users/:id`: Baja lógica (`isActive = false`).
    - `POST /users/:id/enable`: Reactivación de cuenta (`isActive = true`).
    - Validación en login (`POST /auth/login`): Rechaza usuarios deshabilitados con `403 Forbidden`.
  - **Baja lógica en cascada:** Al dar de baja una publicación (`DELETE /posts/:id`), se marcan como eliminados (`isDeleted = true`) todos sus comentarios asociados.
  - **Controlador de Estadísticas (`/stats`):** Filtro por rango de fechas (`startDate`, `endDate`) mediante agregaciones de MongoDB:
    - `GET /stats/posts-by-user`: Cantidad de publicaciones por usuario.
    - `GET /stats/comments-by-date`: Cantidad de comentarios por día/fecha.
    - `GET /stats/comments-by-post`: Cantidad de comentarios por publicación.
- **Frontend (Angular + CSS Puro):**
  - **`adminGuard`:** Protección de rutas `/dashboard/usuarios` y `/dashboard/estadisticas`.
  - **Navbar dinámico:** Accesos «Usuarios» y «Estadísticas» visibles únicamente para administradores.
  - **Panel de Usuarios (`/dashboard/usuarios`):** Tarjetas estilo Post-it, selector con 2 radio buttons para rol, subida de foto y conmutador Habilitar/Deshabilitar con modal de confirmación.
  - **Panel de Estadísticas (`/dashboard/estadisticas`):** Selector de rango de fechas con Chart.js (gráfico de barras, gráfico de líneas y gráfico de dona) en colores pastel de PostIt.
  - **PWA:** Service Worker (`@angular/service-worker`), Web App Manifest (`manifest.webmanifest`) y metadatos para instalación como app nativa.
  - **3 Pipes Standalone:**
    - `relativeTime`: Fechas relativas amigables («Hace 5 minutos», «Ayer», etc.).
    - `truncate`: Recorte de textos largos con puntos suspensivos configurables.
    - `roleFormat`: Formateo limpio del rol del usuario (`Administrador` / `Usuario`).
  - **3 Directivas Standalone:**
    - `appStickyNoteTilt`: Inclinación orgánica sutil de notas adhesivas con alisado al hover.
    - `appClickOutside`: Detección de clics externos para cierre automático de menús.
    - `appRoleBadgeStyle`: Estilizado dinámico en pastilla pastel según rol.

### Integración de Cloudinary y Despliegue en Producción:
- **Backend (Render):**
  - Módulo `CloudinaryModule` y servicio `CloudinaryService` para subida persistente a Cloudinary con `memoryStorage()` (eliminando la dependencia de almacenamiento local efímero `/uploads`).
  - Subida de avatar en `POST /auth/register` y fotos de publicaciones en `POST /posts` con guardado exclusivo de `secure_url` en MongoDB.
  - CORS configurado en `src/main.ts` con soporte para `localhost`, dominios `*.vercel.app` y variable de entorno `FRONTEND_URL`, permitiendo credenciales.
  - Lectura de credenciales mediante `@nestjs/config` (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`).
- **Frontend (Vercel):**
  - Archivo `frontend/vercel.json` con regla de reescritura hacia `/index.html` para soporte de SPA routing sin errores 404.
  - Configuración de entornos `environment.ts` y `environment.prod.ts` con reemplazo de archivo automático en producción para apuntar a la URL del backend en Render.

