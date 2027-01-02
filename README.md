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

## Base de datos

Neon: proyecto independiente `ponele-tick`, ramas `preview` y `production`. Mantener credenciales y datos separados. Configurar la URL pooled como `DATABASE_URL` para la aplicación y la URL directa como `DATABASE_URL_UNPOOLED` para las migraciones; nunca guardar credenciales en Git.

```sh
npm run db:generate   # después de modificar src/db/schema.ts
npm run db:migrate    # revisar el SQL y apuntar a la rama correcta
npm run test:db       # PostgreSQL embebido, vacío, migraciones e aislamiento
```

Aplicar primero las migraciones a Preview; nunca migrar Production automáticamente durante el build. La primera migración define usuarios, preferencias, categorías y elementos. La identidad proviene exclusivamente de la sesión Google. La capa de acceso de servidor limita cada lectura y modificación al propietario, y la clave foránea compuesta impide asignar categorías de otros usuarios. Las preferencias nacen con los valores del MVP. La fecha de planificación es una fecha local, separada de la marca de finalización con zona horaria. Las listas flexibles no dependen de una semana o mes concreto.

Cada fila de elementos representa una aparición independiente, con su propio estado y fecha de finalización. El motor y la relación con las series recurrentes se incorporaron en #11. La edición de toda la serie es parte de #12.

## Navegación

La pantalla privada comparte el layout de navegación de escritorio y celular (punto de corte de 768 px). Los destinos tienen URLs independientes y permiten navegación de historial con enlaces Next.js. Las pantallas sin funcionalidad implementada muestran un estado provisional; creación de tareas, detalles, listas y filtros se desarrollan en sus tickets correspondientes. Al implementar detalle, usar navegación por historial para regresar al origen conservando filtros y scroll.

## Creación de tareas

El formulario global permite nombre, planificación y categoría. Más opciones incluye prioridad, hora, tick, evento y notas. Se inicializan las cinco categorías acordadas una sola vez por cuenta, incluso para usuarios preexistentes (migración 0001). La captura rápida del final de cada lista conserva su contexto; una tarea creada desde el formulario navega hacia su lista o fecha. El tick de las filas es solo visual hasta #6, el calendario completo se incorpora en #14 y la recurrencia/recordatorios en sus tickets.

## Ticks y filas

La fila común tiene un checkbox independiente del enlace de título. El tick actualiza visualmente el orden de forma optimista, guarda la hora del servidor, y revierte si falla la escritura. Se conserva la separación de pendientes y completadas por lista y la cuenta excluye los eventos sin checkbox. El detalle de lectura abre por ID del propietario; edición completa y retorno contextual en #7, recurrencia y recordatorios en sus tickets.

## Detalle y planificación

Detalle independiente de la navegación principal, con modo edición, cambio de planificación, corrección de finalización en zona horaria local, duplicación sin tick y borrado lógico con confirmación. El retorno usa el historial cuando se abre desde una lista; la recuperación de papelera llega en #17. Hoy muestra las tareas de hoy, un día navegable (Mañana por defecto) y Esta semana (lista flexible). Las flechas cambian un día hacia atrás o adelante; el título indica Hoy, Mañana, Próximo día de la semana (2 a 7 días), En X días o Hace X días. Si se selecciona Hoy, se usa el bloque superior sin duplicarlo. Actualiza las fechas al cambiar el día (también al retomar el foco), sin trasladar vencidas ni listas flexibles. Las apariciones recurrentes futuras se muestran con el tick deshabilitado hasta que llegue su fecha.

## Orden y movimiento

Modo persistido por lista o fecha, prioridad alta/media/baja sin borrar posiciones manuales. Agarre con mouse o pulsación prolongada en pantalla táctil; menú con Subir/Bajar y Mover. El servidor valida propietario, planificación y grupo de completado, ordena el grupo completo (incluidos elementos ocultos) y mantiene el orden relativo del resto. Las tareas nuevas se insertan arriba. La validación táctil real queda pendiente.

## Categorías

Administración con nombre, color, diez íconos y vista previa, arrastre y botones de orden, y eliminación con confirmación que conserva las tareas sin categoría (incluida la papelera). La vista de cada categoría agrupa por planificación y permite filtros por fecha, estado y prioridad; un filtro de fecha excluye listas flexibles sin fecha. El formulario contextual preselecciona la categoría.

## Recurrencias: criterio de fechas (ticket #11)

Una regla se ancla en una fecha local. Semana de lunes a domingo; horarios de pared locales, sin convertirlos a UTC ni desplazarlos por horario de verano. Un día del mes inexistente (31 en febrero), ordinal inexistente o 29 de febrero en un año no bisiesto se omite, sin moverlo al último día. La fecha final es inclusiva y el límite por cantidad cuenta únicamente apariciones programadas, no ticks. El inicio es el límite inferior: si no coincide con el patrón, la primera aparición es la primera fecha que sí coincide.

## Edición de series (#12)

Las apariciones retienen fecha original e identidad. Una excepción individual puede cambiar hora o fecha concreta sin trasladar las otras apariciones. Los cambios de esta y futuras se registran desde la fecha original seleccionada; cambiar solo los datos conserva el anclaje y el límite existentes, cambiar el patrón inicia un nuevo tramo (su cantidad se cuenta desde ese inicio). Todas las apariciones aplica los datos a los tramos de la serie; cambiar el patrón se ancla al inicio original. Las apariciones ya completadas conservan su contenido, fecha y tick anteriores; las excepciones individuales de otras fechas también se conservan. Al modificar un patrón, la fecha seleccionada debe seguir encajando en él. Las apariciones pendientes generadas antes de un cambio y que ya no encajan quedan suprimidas, no se borran físicamente. El borrado de una serie o un tramo registra un rango recuperable y una identificación de lote en las apariciones existentes; la interfaz de restauración llega en #17.

## Semana (#13)

Siete días en una lista vertical tanto en web como en celular, con Hoy destacado, navegación de siete en siete y respeto del inicio de semana configurado. El celular permite alternar Día/Semana y recuerda el modo en el almacenamiento del dispositivo. Una sola captura al final, con fecha seleccionable en modo semana. Las ocurrencias futuras se muestran como planificación, con tick deshabilitado. Las consultas de rangos materializan en lotes de hasta 42 días.

## Calendario (#14)

Grilla mensual con días vecinos, inicio de semana configurable, navegación por mes, Hoy y panel inferior editable con la fila común. En móvil se muestran puntos por categorías presentes; escritorio hasta tres títulos y contador del resto. Seleccionar un día vecino navega a su mes. La captura del día funciona aunque no tenga tareas. Las apariciones recurrentes pasadas y actuales se pueden completar; las futuras se ven sin habilitar el tick.

## Búsqueda (#15)

Busca texto literal sin distinguir mayúsculas en nombre y notas, con filtros combinables de categoría (incluye Sin categoría), estado, prioridad, planificación y rango de fechas. Las tareas sin fecha no coinciden con un rango de fechas. Se consultan apariciones existentes, incluido hoy; las recurrentes futuras quedan reservadas a vistas de planificación. Las apariciones pasadas aún no generadas se consultan navegando el calendario. Las filas mantienen los ticks, menús y datos de contexto, y al volver del detalle se conserva la URL de búsqueda.

## Archivo (#16)

Separado de papelera. Archivar una recurrencia permite elegir una aparición o toda la serie; el historial se mantiene consultable en Archivo. Restaurar conserva identidad, configuración y ticks; las fechas pendientes atravesadas durante una pausa completa se omiten (sin generar atrasos). Los elementos restaurados y la serie tienen una barrera temporal `notificationNotBefore` para que el futuro motor de avisos ignore recordatorios anteriores a la restauración. La entrega push todavía no está implementada.

## Papelera (#17)

No tiene vaciado automático. Restaura elementos individuales o lotes de una serie conservando los datos originales y la categoría si aún existe. El borrado definitivo exige confirmación desde la interfaz, se limita a elementos borrados del propietario y elimina físicamente los datos de esas apariciones. Para que una aparición recurrente purgada no vuelva a aparecer, conserva únicamente la fecha excluida o el rango cancelado permanente en la serie; si se purga una serie completa sin otros elementos asociados, también se elimina su plantilla.

## Configuración (#18)

Preferencias persistidas por cuenta: planificación y prioridad iniciales, orden predeterminado, primer día de semana, posposición (opciones predefinidas o minutos personalizados), avisos push y sonido. El contexto explícito de una lista o día tiene prioridad frente al valor inicial. Apariencia oscura fija y cierre de sesión Google. Los controles de avisos guardan preferencias; todavía no activan permisos ni envíos push.

## PWA (#19)

Manifiesto instalable y modo independiente, iconos PNG (incluido maskable), registro de service worker sin guardar datos privados ni encolar mutaciones, aviso de desconexión y página de error de red. Desde Chrome Android: menú ⋮ > Instalar aplicación / Agregar a pantalla principal, o botón de instalación en Configuración cuando el navegador lo ofrece. La web y la aplicación instalada utilizan el mismo origen, cuenta y base. Pruebas HTTP locales del manifiesto, dimensiones y worker; faltan instalación, login y sincronización cruzada en un Android físico. No se afirma que estén comprobados.

## Configuración de recordatorios (#20)

Cada aparición admite cero a veinte avisos independientes, relativos al horario programado (inicio o minutos antes) o a una hora local explícita en la fecha de la tarea. No se requiere hora de tarea si el aviso es explícito; sí fecha concreta. Cada aviso tiene identidad estable, texto opcional y posposición individual o general. Las series heredan sus avisos en cada aparición; las excepciones y cambios de alcance conservan el modelo de historial. Se calcula la hora real en la zona del usuario: un horario local inexistente por cambio de hora no se programa (no se desplaza). No se permite mover elementos con avisos a listas sin fecha sin quitar los avisos primero. Configuración y cálculo verificados; el envío push y la programación automática aún no están habilitados.

## Transporte push y despacho (#21, preparación)

El dispositivo se vincula solo mediante una acción explícita del usuario y dentro de su sesión; el endpoint debe pertenecer a un proveedor push conocido. Un identificador de dispositivo en cookie HttpOnly permite desactivar su suscripción al cerrar sesión; la interfaz también intenta desuscribir el navegador y cerrar avisos visibles. El service worker revalida la sesión, el dispositivo, el aviso y la tarea antes de mostrarlo, y abre su detalle al tocarlo. No se envían títulos o mensajes en el payload externo, solo el ID de entrega.

`POST /api/reminders/dispatch` está protegido por `PUSH_DISPATCH_SECRET` (Authorization: Bearer). Reúne apariciones desde ayer hasta siete días adelante, calcula avisos en la zona local y admite retrasos de hasta veinte minutos. Antes de cada intento comprueba estado, suscripción, configuración y horario, reclama una entrega única por cuenta, dispositivo, aparición, aviso y fecha. Para priorizar no duplicar, un intento de resultado ambiguo no se reintenta: puede perderse un aviso, pero no se duplica un intento registrado. Los avisos ya entregados al proveedor no pueden retirarse, aunque se revalida antes de mostrarlos. Si el proveedor devuelve 404/410 se desactiva esa suscripción.

La entrega depende de las variables VAPID y del secret de despacho, independientes por ambiente. El endpoint queda inactivo sin esa configuración. Vercel Hobby no ejecuta el cron tradicional frecuentemente ni en Preview: no se contrató un programador, no se activó ningún cron y no se enviaron avisos reales. Se necesita elegir un programador externo o una alternativa de Vercel, y verificar el flujo en Android. El snooze interactivo se incorpora en su ticket posterior.
