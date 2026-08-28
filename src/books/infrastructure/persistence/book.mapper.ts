import { Book, BookSnapshot } from '../../domain/book';
import { BookStatus } from '../../domain/book-status';

/**
 * Traduccion entre la fila SQL (columnas en espanol, del diccionario de datos) y el
 * dominio (ingles). Es el UNICO punto del sistema donde conviven ambos vocabularios
 * (SPEC, convencion de idioma).
 */
export type BookRow = {
  id_libro: number;
  isbn: string | null;
  titulo: string;
  subtitulo: string | null;
  anio_publicacion: number | null;
  edicion: string | null;
  editorial: string | null;
  idioma: string | null;
  descripcion: string | null;
  numero_paginas: number | null;
  ubicacion: string | null;
  portada: string | null;
  estado: 'borrador' | 'publicado';
  autor: string | null;
  es_favorito: boolean;
  es_destacado: boolean;
  orden_destacado: number | null;
  fecha_publicacion: Date | null;
  creado_en: Date;
  actualizado_en: Date;
  categorias: number[] | null;
};

export function toDomain(row: BookRow): Book {
  const snapshot: BookSnapshot = {
    id: row.id_libro,
    isbn: row.isbn,
    title: row.titulo,
    subtitle: row.subtitulo,
    publicationYear: row.anio_publicacion,
    edition: row.edicion,
    publisher: row.editorial,
    language: row.idioma,
    description: row.descripcion,
    pageCount: row.numero_paginas,
    shelfLocation: row.ubicacion,
    cover: row.portada,
    status: row.estado === 'publicado' ? BookStatus.Published : BookStatus.Draft,
    author: row.autor,
    isFavorite: row.es_favorito,
    isFeatured: row.es_destacado,
    featuredPosition: row.orden_destacado,
    publishedAt: row.fecha_publicacion,
    createdAt: row.creado_en,
    updatedAt: row.actualizado_en,
    categoryIds: row.categorias ?? [],
  };
  return Book.fromSnapshot(snapshot);
}

/** Valores posicionales para INSERT/UPDATE, en el orden que usan las consultas. */
export function toColumns(snapshot: BookSnapshot): unknown[] {
  return [
    snapshot.isbn,
    snapshot.title,
    snapshot.subtitle,
    snapshot.publicationYear,
    snapshot.edition,
    snapshot.publisher,
    snapshot.language,
    snapshot.description,
    snapshot.pageCount,
    snapshot.shelfLocation,
    snapshot.cover,
    snapshot.status === BookStatus.Published ? 'publicado' : 'borrador',
    snapshot.author,
    snapshot.isFavorite,
    snapshot.isFeatured,
    snapshot.featuredPosition,
    snapshot.publishedAt,
  ];
}

export const WRITABLE_COLUMNS = [
  'isbn',
  'titulo',
  'subtitulo',
  'anio_publicacion',
  'edicion',
  'editorial',
  'idioma',
  'descripcion',
  'numero_paginas',
  'ubicacion',
  'portada',
  'estado',
  'autor',
  'es_favorito',
  'es_destacado',
  'orden_destacado',
  'fecha_publicacion',
] as const;
