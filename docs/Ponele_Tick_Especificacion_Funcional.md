# Ponele Tick — Especificación funcional del MVP

**Versión:** 1.0 · **Fecha:** 30/12/2026 · **Estado:** diseño funcional acordado; pendiente de implementación y validación en uso.

## 1. Propósito y alcance

Ponele Tick es una aplicación personal para organizar tareas, eventos, listas y recordatorios. Debe priorizar la captura rápida, la claridad de las tareas pendientes y la flexibilidad de planificación. Su primera versión será una PWA instalable en Android, adaptable a celular y computadora, con tema oscuro.

**MVP:** cuentas individuales mediante Google, tareas/eventos unificados, planificación temporal, categorías, recurrencia flexible, recordatorios push, vistas Hoy/Semana/Calendario/Este mes/Algún día, búsqueda, papelera, configuración y orden manual.

**Fuera del MVP:** listas compartidas, funcionamiento offline, estadísticas, rachas, subtareas, duración estimada, eventos de varios días, voz/lenguaje natural e integración con Google Keep.

## 2. Modelo conceptual

### 2.1 Elemento único: tarea/evento

No existen tipos técnicos obligatoriamente separados para tarea y evento. Cada elemento tiene **título obligatorio** y el resto de sus propiedades son opcionales o tienen valor por defecto:

- Checkbox: opcional; activado por defecto. Un evento también puede tener checkbox.
- Indicador visual de evento: opcional, independiente del checkbox.
- Categoría: cero o una.
- Prioridad: Alta, Media o Baja; predeterminada Media.
- Planificación: fecha concreta o grupo flexible (Esta semana, Este mes, Algún día).
- Hora: opcional; no requiere duración.
- Recurrencia: opcional.
- Recordatorios: cero o varios por elemento.
- Notas: opcionales.
- Estado de completado y fecha/hora real de finalización: por aparición cuando hay recurrencia.

Si se crea desde el botón global Agregar, la planificación predeterminada es **Esta semana**. Si se crea desde una fecha, categoría o lista concreta, hereda ese contexto.

### 2.2 Planificación flexible

«Esta semana», «Este mes» y «Algún día» son grupos de planificación, independientes de las categorías temáticas. No se trasladan automáticamente al pasar la semana o el mes y no generan alertas de atraso. Una tarea con fecha concreta no completada permanece en su fecha original; no hay contador ni sección especial de vencidas.

## 3. Componente único de filas y orden

**Todas las listas** (Hoy, Semana, Este mes, Algún día, categoría, día seleccionado en Calendario, resultados de búsqueda) comparten el mismo lenguaje visual:

- Checkbox opcional a la izquierda.
- Título compacto en el centro (habitualmente una línea; máximo dos).
- A la derecha, indicadores discretos: dos flechas de recurrencia, calendario de evento, campana de recordatorio, y los que correspondan; los íconos pueden coexistir.
- Punto de color de categoría cuando sea útil.
- No mostrar notas largas en la fila; en búsqueda sí se admite metadato secundario de categoría y fecha.
- Pendientes siempre primero; completadas al final, tachadas y con tick reversible. **Nunca se mezclan ambos grupos.**
- Drag & drop para ordenar manualmente todas las tareas, dentro de su propio grupo (pendientes o completadas). En móvil, pulsación prolongada; en web, mouse. Se conserva el orden manual. Pasar de un grupo a otro solo con el tick. Mover a otra fecha o lista es una acción diferente.
- Al crear una tarea, se coloca arriba de las pendientes en orden manual.

En las listas de tareas tipo Hoy o en el panel de un día seleccionado, agregar una **única fila integrada «+ Agregar tarea» al final de la lista pertinente**. No repetir entradas de creación en todos los bloques indiscriminadamente. Al tocarla, aparece un campo rápido; Enter crea el elemento, heredando el contexto. El botón global Agregar sigue disponible para el formulario completo.

## 4. Navegación

**Celular:** barra inferior «Hoy | Semana | Agregar | Calendario | Más». «Más» incluye Este mes, Algún día, categorías, búsqueda, papelera y configuración.

**Web:** barra lateral con Hoy, Semana, Calendario, Este mes, Algún día y Categorías; acceso a búsqueda, papelera y configuración.

Navegación de períodos mediante flechas anterior/siguiente y botón «Hoy». No hace falta selector de fecha como mecanismo principal de navegación. Al cerrar un detalle, volver a la vista y posición de scroll anteriores.

## 5. Pantallas

### 5.1 Hoy

Dos secciones siempre expandidas: «Hoy» (elementos fechados para el día) y «Esta semana» (planificación flexible). En celular se apilan con scroll; en web son dos columnas. Filas compactas compartidas. Completadas debajo de pendientes. Captura rápida contextual al final de la lista correspondiente, sin controles redundantes.

### 5.2 Semana

Vista de siete días de lunes a domingo, **vertical, uno debajo del otro, tanto en celular como en web**; se descartó la grilla de siete columnas para esta pantalla. En celular también se puede alternar entre modo «Día» y «Semana». Flechas y botón Hoy. Mostrar apariciones recurrentes en sus fechas. Las futuras se visualizan, pero no se pueden completar anticipadamente; las pasadas sí.

### 5.3 Calendario

Grilla mensual. En celular, celdas pequeñas con puntos de colores por categoría; al elegir una fecha, debajo aparece su lista. En web, cada celda puede mostrar hasta tres títulos compactos y «+N más»; al seleccionar un día aparece **debajo una mini vista de Hoy**, con checkboxes funcionales, íconos y «+ Agregar tarea» contextual para esa fecha. La mini vista de celular también usa el mismo componente de lista y permite marcar ticks.

### 5.4 Este mes y Algún día

Listas de elementos asignados a sus respectivos grupos flexibles, con el mismo formato, orden y acciones del componente compartido.

### 5.5 Categorías

Categorías iniciales: Casa, Deporte, Trabajo, Personal, Facu. Cada elemento admite como máximo una categoría, o ninguna. Dentro de una categoría **solo existe vista «Por planificación»**: grupos Esta semana, Este mes, Algún día y elementos con fecha concreta; no hay alternador «Todas». Mantener formato de filas y orden de pendientes/completadas dentro de cada grupo.

Administración: crear, renombrar, cambiar color e ícono, ver vista previa, reordenar categorías con drag & drop y eliminar con confirmación. Al eliminar categoría, **las tareas no se eliminan**: quedan sin categoría. Biblioteca inicial de diez íconos, ampliable más adelante.

### 5.6 Crear tarea

Formulario rápido con nombre, planificación y categoría; opciones avanzadas desplegables para prioridad, hora, checkbox, indicador de evento, recurrencia, recordatorios y notas. Solo el nombre es obligatorio. Si se crea desde contexto específico, preseleccionar fecha/categoría/grupo. El botón global Agregar abre el formulario completo; la fila «+ Agregar tarea» ofrece captura rápida.

### 5.7 Detalle y edición

Pantalla completa en celular y web, con lectura y botón «Editar» para modificar campos en el mismo lugar. Guardar/Cancelar, aviso por cambios sin guardar. Mostrar fecha, hora, categoría, prioridad, recordatorios, recurrencia y notas, sin llenar la pantalla de campos vacíos innecesarios. Checkbox e indicador de evento configurables por separado. Al completar, registrar automáticamente fecha y hora real; permitir corregirla manualmente. Acciones adicionales: mover, duplicar, enviar a papelera. Volver al origen conservando posición.

### 5.8 Búsqueda

Buscar por título y notas. Filtros: categoría, estado (todas, pendientes, hechas), prioridad y fecha/período. Resultados con el componente de fila compartido, mostrando categoría y fecha como metadato secundario. Ticks utilizables desde resultados.

### 5.9 Papelera

Borrado lógico (soft delete), recuperación y eliminación definitiva con confirmación. Opción «Vaciar papelera» con confirmación. **Sin vaciado automático en MVP**. Al recuperar, restaurar categoría, fecha y planificación originales. Los elementos eliminados no cuentan como activos en las vistas ni en las búsquedas normales.

### 5.10 Configuración

Cuenta con Google y cerrar sesión; habilitar notificaciones push; sonido cuando el dispositivo lo permita; tiempo predeterminado de posposición (10, 30, 60, 120 minutos o 1 día; por defecto 1 hora); planificación predeterminada (Esta semana); prioridad predeterminada (Media); primer día de la semana (lunes o domingo); apariencia oscura fija en MVP. Pedir permiso de notificaciones al activarlas, no al iniciar la aplicación.

## 6. Recurrencias

Opciones rápidas: diaria, semanal, mensual, anual y «Personalizar…», con flexibilidad comparable a Google Calendar:

- Intervalo: cada N días/semanas/meses/años.
- Semanal: elegir uno o varios días (por ejemplo lunes, miércoles y viernes).
- Mensual: día del mes (por ejemplo el 15) o día ordinal (primer sábado, segundo martes, último viernes, etc.).
- Fin: nunca, fecha de finalización o después de N apariciones.
- Una aparición por fecha y por serie; para dos apariciones en un mismo día se crean series/tareas distintas.
- Cada aparición tiene **checkbox y estado independientes**: completar lunes no completa miércoles ni viernes. Guardar historial y fecha/hora real de finalización por aparición.
- Edición de series: «Solo esta vez», «Esta y las futuras» o «Todas las apariciones», conservando el historial pertinente.
- No permitir completar anticipadamente una aparición futura; sí completar apariciones pasadas.

La interfaz de recurrencia personalizada incluye resumen legible de la regla configurada.

## 7. Recordatorios y notificaciones

- Cero o múltiples recordatorios por elemento; horarios absolutos, relativos o personalizados, incluso para elementos sin hora.
- Notificar tareas incompletas; un evento sin checkbox también puede generar aviso.
- Sin repetición automática insistente si se ignora una notificación.
- Posponer por defecto una hora, configurable por usuario y en la acción.
- Tocar una push abre el detalle de **esa aparición específica** de la tarea recurrente.
- Cuando el sistema lo permita, botones de notificación «Hecho» y «Posponer».
- Sin bandeja interna de notificaciones en MVP.
- Respetar restricciones de notificaciones push y PWA del sistema operativo/navegador; probar en Android real.

## 8. Tecnología y experiencia

- Next.js + TypeScript.
- Tailwind CSS y shadcn/ui.
- PostgreSQL en Neon y Drizzle ORM.
- Deploy en Vercel.
- Autenticación con Google y datos aislados por usuario.
- PWA instalable en Android; online en MVP.
- Diseño responsive, oscuro, moderno, con acentos de color; identidad visual definitiva pendiente.
- Idioma de interfaz: español.

## 9. Criterios de aceptación transversales

1. Se puede crear un elemento solo con su nombre; sin completar campos adicionales.
2. Un evento puede llevar checkbox y un ícono de calendario simultáneamente.
3. Una tarea recurrente muestra el ícono de dos flechas; puede coexistir con ícono de evento y recordatorio.
4. En cualquier lista, pendientes aparecen arriba y hechas abajo; al marcar/desmarcar se actualiza inmediatamente la ubicación.
5. El drag & drop reordena dentro del mismo grupo y conserva el orden entre sesiones.
6. Las vistas usan el mismo componente visual de fila y no duplican controles de creación innecesariamente.
7. Una serie lunes-miércoles-viernes genera tres apariciones independientes por semana, cada una marcable por separado en su fecha.
8. Las tareas flexibles no se vuelven automáticamente atrasadas ni cambian de grupo por cambio de calendario.
9. Calendario permite marcar ticks y agregar tareas para el día seleccionado sin abrir el detalle.
10. La papelera permite recuperar elementos con sus datos originales y no se vacía sola.
11. Las notificaciones de recurrencias abren la aparición correcta.
12. La aplicación funciona en celular y web, conservando el diseño y comportamiento aprobados.

## 10. Decisiones pendientes y validación posterior

- Afinar paleta, logo y marca visual.
- Ampliar biblioteca de íconos de categorías si hace falta.
- Detalles finos de orden/drag & drop en listas filtradas o agrupadas, sin romper la separación de estados.
- Reglas exactas de recurrencia para fechas inexistentes (por ejemplo día 31 en febrero), cambios de horario y edición retroactiva; definir antes de implementar el motor de recurrencia.
- Estrategia técnica de envío y programación de push, permisos y compatibilidad según dispositivo.
- Validar ergonomía de formularios y densidad visual con la aplicación real; el diseño está aprobado **provisionalmente** y es ajustable.

---

**Fuente de verdad funcional inicial:** decisiones tomadas durante el diseño colaborativo de Ponele Tick. Este documento no implica que la aplicación esté implementada.
