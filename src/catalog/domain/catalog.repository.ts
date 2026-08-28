export type Category = { id: number; slug: string; name: string };

/** PUERTO de solo lectura para los catalogos de apoyo (ISP: no mezcla escritura). */
export interface CatalogRepository {
  listCategories(): Promise<Category[]>;
  findCategoriesByIds(ids: number[]): Promise<Category[]>;
  listLanguages(): Promise<string[]>;
  listPublishers(search?: string): Promise<string[]>;
}

export const CATALOG_REPOSITORY = Symbol('CatalogRepository');
