import { BadGatewayException, BadRequestException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { randomBytes } from 'crypto';

/** Fichier reçu par multer, gardé en mémoire. */
export interface Upload { originalname: string; size: number; buffer: Buffer }
export interface Stored { name: string; mime: string; size: number; publicId: string; resourceType: string }

/** 10 Mo : limite du compte Cloudinary pour une image ou un document. */
export const MAX_BYTES = 10 * 1024 * 1024;
export const MAX_FILES = 5;

const starts = (b: Buffer, hex: string) => b.subarray(0, hex.length / 2).toString('hex') === hex;
/** Word, Excel et PowerPoint récents : archive contenant le dossier propre au logiciel. */
const office = (dir: string) => (b: Buffer) => starts(b, '504b0304') && b.includes('[Content_Types].xml') && b.includes(`${dir}/`);
const legacy = (b: Buffer) => starts(b, 'd0cf11e0a1b11ae1');
const OOXML = 'application/vnd.openxmlformats-officedocument';
/** Types acceptés (décision du 2026-12-19). Le contenu est vérifié, pas seulement l'extension. */
const TYPES: Record<string, { mime: string; image?: true; is: (b: Buffer) => boolean }> = {
  jpg: { mime: 'image/jpeg', image: true, is: (b) => starts(b, 'ffd8ff') },
  png: { mime: 'image/png', image: true, is: (b) => starts(b, '89504e470d0a1a0a') },
  webp: { mime: 'image/webp', image: true, is: (b) => starts(b, '52494646') && b.subarray(8, 12).toString() === 'WEBP' },
  pdf: { mime: 'application/pdf', is: (b) => b.subarray(0, 1024).includes('%PDF-') },
  docx: { mime: `${OOXML}.wordprocessingml.document`, is: office('word') },
  xlsx: { mime: `${OOXML}.spreadsheetml.sheet`, is: office('xl') },
  pptx: { mime: `${OOXML}.presentationml.presentation`, is: office('ppt') },
  doc: { mime: 'application/msword', is: legacy },
  xls: { mime: 'application/vnd.ms-excel', is: legacy },
  ppt: { mime: 'application/vnd.ms-powerpoint', is: legacy },
};

/** Nom lisible et sans caractère dangereux. multer lit les noms en latin1 alors que les navigateurs les envoient en UTF-8. */
const cleanName = (raw: string) => Buffer.from(raw, 'latin1').toString('utf8').normalize('NFC').replace(/[\u0000-\u001f\u007f"\\/:*?<>|]/g, '_').slice(-200).trim() || 'fichier';

/** Vérifie tous les fichiers avant d'en envoyer un seul. */
export function checkFiles(files: Upload[]) {
  return files.map((f) => {
    const name = cleanName(f.originalname);
    const ext = name.split('.').pop()!.toLowerCase().replace('jpeg', 'jpg');
    const type = Object.prototype.hasOwnProperty.call(TYPES, ext) ? TYPES[ext] : undefined;
    if (!type || !type.is(f.buffer)) throw new BadRequestException(`« ${name} » n’est pas accepté. Formats possibles : JPG, PNG, WebP, PDF, Word, Excel, PowerPoint.`);
    return { name, ext, mime: type.mime, image: !!type.image, size: f.size, buffer: f.buffer };
  });
}

/** Fichiers privés : type « authenticated » chez Cloudinary, jamais d'adresse publique. L'API contrôle l'accès puis transmet le fichier. */
@Injectable()
export class FilesService {
  private log = new Logger('Fichiers');
  constructor(private cfg: ConfigService) {}

  private auth() {
    const [cloud_name, api_key, api_secret] = ['CLOUD_NAME', 'API_KEY', 'API_SECRET'].map((k) => this.cfg.get<string>(`CLOUDINARY_${k}`));
    if (!cloud_name || !api_key || !api_secret) throw new ServiceUnavailableException('L’envoi de fichiers n’est pas encore configuré');
    return { cloud_name, api_key, api_secret };
  }

  async store(files: ReturnType<typeof checkFiles>, projectId: string): Promise<Stored[]> {
    const auth = this.auth();
    const done: Stored[] = [];
    try {
      for (const f of files) {
        const resourceType = f.image ? 'image' : 'raw';
        const public_id = `${randomBytes(16).toString('hex')}${f.image ? '' : `.${f.ext}`}`;
        const r = await new Promise<{ public_id: string }>((ok, ko) => {
          cloudinary.uploader.upload_stream(
            { ...auth, type: 'authenticated', resource_type: resourceType, folder: `becare/projets/${projectId}`, public_id, timeout: 60_000 },
            (e, res) => (e || !res ? ko(new Error(e?.message ?? 'réponse vide')) : ok(res)),
          ).end(f.buffer);
        });
        done.push({ name: f.name, mime: f.mime, size: f.size, publicId: r.public_id, resourceType });
      }
      return done;
    } catch (e) {
      this.log.error(`Envoi : ${(e as Error).message}`);
      await this.remove(done);
      throw new BadGatewayException('Le fichier n’a pas pu être enregistré. Réessayez.');
    }
  }

  async read(f: { publicId: string; resourceType: string; mime: string }): Promise<Buffer> {
    const format = f.resourceType === 'image' ? f.mime.split('/')[1].replace('jpeg', 'jpg') : '';
    const url = cloudinary.utils.private_download_url(f.publicId, format, { ...this.auth(), resource_type: f.resourceType, type: 'authenticated', expires_at: Math.floor(Date.now() / 1000) + 120 });
    const res = await fetch(url, { signal: AbortSignal.timeout(30_000) }).catch(() => null);
    if (!res?.ok) {
      this.log.error(`Lecture : ${res?.status ?? 'service injoignable'}`);
      throw new BadGatewayException('Le fichier est momentanément indisponible. Réessayez.');
    }
    return Buffer.from(await res.arrayBuffer());
  }

  /** N'échoue jamais : un fichier resté chez Cloudinary ne doit pas bloquer un effacement. Il est signalé dans les journaux. */
  async remove(files: { publicId: string; resourceType: string }[]) {
    for (const f of files) {
      try {
        await cloudinary.uploader.destroy(f.publicId, { ...this.auth(), type: 'authenticated', resource_type: f.resourceType, invalidate: true });
      } catch (e) {
        this.log.error(`Effacement de ${f.publicId} : ${(e as Error)?.message ?? e}`);
      }
    }
  }
}
