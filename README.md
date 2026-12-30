# Ponele Tick

Aplicación personal de tareas y planificación. Una única aplicación Next.js para web responsive y, al implementar el ticket #19, PWA instalable.

## Desarrollo local

Requisitos: Node.js 22 LTS (22.12 o posterior) o 24 LTS y npm.

```sh
npm ci
npm run dev
```

Abrir http://localhost:3000. Esta primera etapa no requiere credenciales ni servicios externos. Consultar `.env.example` para las variables previstas; nunca incorporar secretos al repositorio.

## Verificación

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

El test de humo arranca el build local en un puerto dinámico y comprueba HTTP 200, idioma y contenido inicial. El script de test construye la aplicación primero.

## Vercel

Proyecto independiente de Biyuya. Framework Next.js, raíz del repositorio, Node.js 22.x, instalación con `npm ci` y build con `npm run build`. Las ramas y pull requests se prueban en Preview; la rama main queda reservada para producción. No requiere variables de entorno en esta etapa.

## Referencias

- [Especificación funcional](docs/Ponele_Tick_Especificacion_Funcional.md)
- [Seguimiento del MVP](https://github.com/nandoramos/ponele-tick/issues/24)
