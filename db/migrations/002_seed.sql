-- Datos de catalogo. Las categorias replican los chips de la vista Inicio.
BEGIN;

INSERT INTO idiomas (nombre) VALUES
  ('Español'), ('Inglés'), ('Francés'), ('Portugués'), ('Alemán')
ON CONFLICT DO NOTHING;

INSERT INTO editoriales (nombre) VALUES
  ('Letrame'), ('Planeta'), ('Alfaguara'), ('Anagrama'), ('Penguin Random House'),
  ('Independiente')
ON CONFLICT DO NOTHING;

INSERT INTO categorias (slug, nombre, orden) VALUES
  ('cuentos-infantiles',   'Cuentos Infantiles',   1),
  ('aventuras-juveniles',  'Aventuras Juveniles',  2),
  ('literatura-clasica',   'Literatura Clásica',   3),
  ('historia-biografias',  'Historia y Biografías', 4),
  ('arte-cultura',         'Arte y cultura',       5),
  ('ciencia-tecnologia',   'Ciencia y Tecnología', 6)
ON CONFLICT (slug) DO NOTHING;

COMMIT;
