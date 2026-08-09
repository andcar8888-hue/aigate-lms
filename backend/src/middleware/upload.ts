import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';

const __dirname = dirname(fileURLToPath(import.meta.url));
// backend/src/middleware -> backend/uploads, resolved relative to this file
// (not process.cwd()) for the same reason env.ts and migrate.ts do — npm
// workspace scripts run with cwd set to backend/, but that's an accident of
// how they're invoked, not something upload paths should depend on.
export const UPLOADS_ROOT = join(__dirname, '../../uploads');
export const IMAGES_DIR = join(UPLOADS_ROOT, 'images');
export const PDFS_DIR = join(UPLOADS_ROOT, 'pdfs');

mkdirSync(IMAGES_DIR, { recursive: true });
mkdirSync(PDFS_DIR, { recursive: true });

// Thrown from a fileFilter to reject a file — the errorHandler middleware
// recognizes this and responds 400, instead of the generic 500 an arbitrary
// thrown Error would get.
export class UploadValidationError extends Error {}

function makeStorage(dir: string) {
  return multer.diskStorage({
    destination: dir,
    filename: (_req, file, cb) => {
      cb(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`);
    },
  });
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export const uploadImage = multer({
  storage: makeStorage(IMAGES_DIR),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      cb(new UploadValidationError('Only JPEG, PNG, WEBP, or GIF images are allowed'));
      return;
    }
    cb(null, true);
  },
});

export const uploadPdf = multer({
  storage: makeStorage(PDFS_DIR),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== 'application/pdf') {
      cb(new UploadValidationError('Only PDF files are allowed'));
      return;
    }
    cb(null, true);
  },
});
