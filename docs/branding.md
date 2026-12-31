# Identidad visual: Lima eléctrica

Paleta oficial aprobada el 31 de diciembre de 2026. Modo oscuro.

| Uso | Hex |
| --- | --- |
| Fondo | `#11120D` |
| Panel | `#24271A` |
| Fondo del tick | `#465621` |
| Principal / tick / selección | `#D0F542` |
| Error / prioridad alta | `#FF6860` |
| Texto | `#F8FAED` |
| Texto secundario | `#AEB49A` |
| Navegación | `#1B1E14` |
| Advertencia | `#F3D66B` |

Usar los tokens semánticos de `src/app/globals.css` en todos los componentes (por ejemplo `bg-card`, `text-primary`, `text-destructive`). Usar texto oscuro sobre el color principal. Mantener los estados de foco visibles y los colores definidos por el usuario en las categorías; una nueva categoría propone el color principal. El color estático del tema se sincroniza con `src/lib/brand.ts`, el manifiesto, el service worker y los iconos PWA.
