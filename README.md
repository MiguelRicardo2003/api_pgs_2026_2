# Biblioteca SMD — API

Backend del Sistema de Biblioteca SMD. NestJS · PostgreSQL · arquitectura hexagonal.

- **Especificación:** [`docs/SPEC.md`](docs/SPEC.md)
- **Despliegue:** [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)
- **Commits:** [`docs/COMMITS.md`](docs/COMMITS.md)
- **Frontend:** https://github.com/DaynoverSmithBertelMoreno/bibliotecaSMD

> **Sin autenticación.** Decisión registrada (SPEC §4): la API es pública y toda escritura
> está abierta. **No exponer a Internet sin una capa de control de acceso delante.**

## Puesta en marcha

```bash
cp .env.example .env
npm install
npm run hooks:install          # valida el formato de los mensajes de commit

docker compose up -d           # o usa un PostgreSQL propio
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/001_init.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/002_seed.sql

npm run dev                    # http://localhost:3000/api/v1
```

`002_seed.sql` es obligatorio: carga idiomas, editoriales y categorías. Sin él, los
desplegables del formulario salen vacíos y no se puede publicar ningún libro.

## Verificación

```bash
npm run typecheck
npm test          # 19 pruebas de dominio
npm run check:arch
```

`check:arch` falla si algún archivo bajo `domain/` importa un framework. Es la comprobación
que impide que la arquitectura se erosione en silencio.

## Arquitectura

```
src/books/
├── domain/          sin dependencias externas — agregado, value objects, PUERTOS
├── application/     un caso de uso por archivo
└── infrastructure/  ADAPTADORES: Postgres, disco, HTTP
```

La flecha de dependencia apunta siempre hacia adentro. Los puertos se definen en `domain/`;
sus adaptadores se atan en `books.module.ts`, la raíz de composición.

## Nombres de columna

Las columnas de la base siguen literalmente el diccionario de datos (español: `id_libro`,
`anio_publicacion`, `ubicacion`). El dominio y la API usan inglés. La traducción ocurre en
un único archivo: `src/books/infrastructure/persistence/book.mapper.ts`.
