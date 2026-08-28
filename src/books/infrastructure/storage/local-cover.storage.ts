import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CoverStorage, IncomingCover } from '../../domain/cover-storage';
import { detectImageType } from '../../domain/cover-policy';

/**
 * Adaptador de disco local. Cambiar a S3 es escribir otra clase que implemente
 * `CoverStorage`: ni el dominio ni los casos de uso se tocan (OCP, SPEC §2.3).
 *
 * El nombre del archivo lo genera el servidor. NUNCA se usa el nombre original:
 * evita travesia de rutas y colisiones (SPEC RN-9).
 */
@Injectable()
export class LocalCoverStorage implements CoverStorage {
  private readonly root = process.env.UPLOAD_DIR ?? './uploads';

  async save(file: IncomingCover): Promise<string> {
    const type = detectImageType(file.buffer);
    const extension = type === 'image/png' ? 'png' : 'jpg';
    const name = `${randomBytes(16).toString('hex')}.${extension}`;

    await mkdir(this.root, { recursive: true });
    await writeFile(join(this.root, name), file.buffer);

    return `/uploads/${name}`;
  }

  async remove(path: string): Promise<void> {
    const name = path.replace(/^\/uploads\//, '');
    if (name.includes('/') || name.includes('..')) return;
    await unlink(join(this.root, name));
  }
}
