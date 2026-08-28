#!/usr/bin/env node
/**
 * Verifica la regla de dependencia de la arquitectura hexagonal (SPEC CA-41):
 * ningun archivo bajo domain/ puede importar un framework o un detalle de infraestructura.
 *
 * Se implementa sin eslint-plugin-import a proposito: son 40 lineas y cero dependencias.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const ROOT = new URL('../src', import.meta.url).pathname;

const FORBIDDEN = [
  '@nestjs',
  'pg',
  'express',
  'axios',
  'class-validator',
  'class-transformer',
  'helmet',
  'typeorm',
  'react',
];

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (entry.name.endsWith('.ts')) yield path;
  }
}

const violations = [];

for await (const file of walk(ROOT)) {
  if (!file.includes('/domain/')) continue;

  const source = await readFile(file, 'utf8');
  for (const match of source.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
    const specifier = match[1];
    if (specifier.startsWith('.') || specifier.startsWith('node:')) continue;

    const root = specifier.split('/').slice(0, specifier.startsWith('@') ? 2 : 1).join('/');
    if (FORBIDDEN.some((f) => root === f || root.startsWith(`${f}/`))) {
      violations.push(`${relative(ROOT, file)} importa "${specifier}"`);
    }
  }
}

if (violations.length > 0) {
  console.error('Regla de dependencia violada — el dominio no puede importar frameworks:\n');
  violations.forEach((v) => console.error(`  ✗ ${v}`));
  process.exit(1);
}

console.log('✓ Regla de dependencia respetada: domain/ no importa ningún framework.');
