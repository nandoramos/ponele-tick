# Ponele Tick

Aplicación personal de tareas y planificación. Una única aplicación Next.js para web responsive y, al implementar el ticket #19, PWA instalable.

## Desarrollo local

Requisitos: Node.js 22 LTS (22.12 o posterior) o 24 LTS y npm.

```sh
npm ci
npm run dev
```

Abrir http://localhost:3000. Para configurar Google OAuth, copiar `.env.example` a `.env.local` y completar las variables. Sin credenciales, la pantalla inicial informa que el acceso todavía no está configurado y las rutas privadas permanecen protegidas. Nunca incorporar secretos al repositorio.

## Verificación

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

Las pruebas arrancan el build local en puertos dinámicos y comprueban el acceso en español, usuario autenticado, protección de rutas, rechazo de sesiones incorrectas, aislamiento de dos identidades sintéticas y cierre de sesión. El script de test construye la aplicación primero.

## Vercel

Proyecto independiente de Biyuya. Framework Next.js, raíz del repositorio, Node.js 22.x, instalación con `npm ci` y build con `npm run build`. Las ramas y pull requests se prueban en Preview; la rama main queda reservada para producción. Usar los dominios fijos `ponele-tick.vercel.app` (rama `main`) y `ponele-tick-preview.vercel.app` (rama `preview`). Configurar `AUTH_URL` con el dominio correspondiente y un `AUTH_SECRET` distinto por entorno. Los secretos de Google se configuran en Vercel y nunca se incluyen en GitHub.

## Referencias

- [Especificación funcional](docs/Ponele_Tick_Especificacion_Funcional.md)
- [Seguimiento del MVP](https://github.com/nandoramos/ponele-tick/issues/24)

## Inicio de sesión con Google

Crear un cliente OAuth 2.0 de tipo **Aplicación web** en Google Auth Platform, dentro de un proyecto propio de Ponele Tick. Configurar la pantalla de consentimiento y, si permanece en modo de prueba, añadir las cuentas de prueba.

URIs de redirección autorizados (exactos):

- `http://localhost:3000/api/auth/callback/google` (desarrollo)
- `https://ponele-tick-preview.vercel.app/api/auth/callback/google` (preview)
- `https://ponele-tick.vercel.app/api/auth/callback/google` (producción)

Se recomienda un cliente independiente para producción y otro para desarrollo/preview. Guardar el ID y el secreto en las variables `AUTH_GOOGLE_ID` y `AUTH_GOOGLE_SECRET` de cada ambiente. Generar `AUTH_SECRET` con un generador criptográfico (por ejemplo, `openssl rand -base64 32`). Usar la URL canónica para iniciar sesión; no usar las URLs efímeras de los deploys para OAuth.

### Aislamiento de datos

Identidad estable del propietario: `google:<sub>`, derivada del identificador de cuenta verificado por Google, no del correo electrónico. No se exponen tokens del proveedor. En cada operación de datos futura, obtener la identidad de `requireAuthenticatedUser()` en el servidor y condicionar lecturas, actualizaciones y eliminaciones a ese propietario. Nunca confiar en un identificador enviado por el cliente. Los recursos de tareas, categorías y preferencias se incorporarán en los tickets correspondientes y deberán probar su propio aislamiento.

Las pruebas automatizadas utilizan tokens cifrados con una clave efímera y no realizan solicitudes a Google. Para completar el ticket #2, hacer login y logout con dos cuentas reales y comprobar que no se intercambian sesiones. Repetir el aislamiento de recursos cuando se implemente la base de datos.
