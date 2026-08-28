import { Transform, Type } from 'class-transformer';
import { IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/**
 * Los DTOs validan FORMA (tipo y presencia). Las reglas —longitudes máximas, rangos,
 * dígito de control— viven en el dominio, no aquí.
 *
 * No es un detalle estético: duplicar `@MaxLength(200)` en el adaptador significa que
 * un título largo se rechaza con 400 (petición malformada) en lugar de 422 (error de
 * validación), y que la regla puede divergir entre capas. Dejando pasar la forma, el
 * agregado responde con el error correcto y con el campo señalado (SPEC CA-6, CA-7).
 *
 * `status` NO aparece en ningún DTO de escritura: el estado solo cambia por /publish y
 * /unpublish. Con `forbidNonWhitelisted`, enviarlo produce 400 (SPEC RN-1, CA-15).
 */
export class CreateBookDto {
  @IsString()
  @Transform(trim)
  title!: string;

  @IsOptional() @IsString() @Transform(trim) isbn?: string | null;
  @IsOptional() @IsString() @Transform(trim) subtitle?: string | null;
  @IsOptional() @IsString() @Transform(trim) author?: string | null;
  @IsOptional() @IsString() @Transform(trim) edition?: string | null;
  @IsOptional() @IsString() @Transform(trim) publisher?: string | null;
  @IsOptional() @IsString() @Transform(trim) language?: string | null;
  @IsOptional() @IsString() @Transform(trim) shelfLocation?: string | null;
  @IsOptional() @IsString() description?: string | null;

  /** Año, no fecha: el diccionario declara SMALLINT (SPEC §12.1-1). */
  @IsOptional() @IsInt() @Type(() => Number) publicationYear?: number | null;

  @IsOptional() @IsInt() @Type(() => Number) pageCount?: number | null;

  @IsOptional() @IsArray() @IsInt({ each: true }) @Type(() => Number) categoryIds?: number[];
}

export class UpdateBookDto extends CreateBookDto {
  @IsOptional() @IsString() @Transform(trim) declare title: string;
}

/** En los parámetros de consulta sí se acotan los rangos: no son reglas de negocio. */
export class CatalogQueryDto {
  @IsOptional() @IsString() q?: string;
  @IsOptional() @IsInt() @Type(() => Number) categoryId?: number;
  @IsOptional() @IsString() language?: string;
  @IsOptional() @IsString() publisher?: string;
  @IsOptional() @IsIn(['recent', 'title', 'featured']) sort?: 'recent' | 'title' | 'featured';
  @IsOptional() @IsInt() @Min(1) @Type(() => Number) page?: number;
  @IsOptional() @IsInt() @Min(1) @Type(() => Number) limit?: number;
}

export class ManageQueryDto {
  @IsOptional() @IsIn(['all', 'published', 'draft']) status?: 'all' | 'published' | 'draft';
  @IsOptional() @IsInt() @Min(1) @Type(() => Number) page?: number;
  @IsOptional() @IsInt() @Min(1) @Type(() => Number) limit?: number;
}

export class FlagDto {
  @IsBoolean() value!: boolean;
}
