import { Router, Request, Response, NextFunction } from 'express';
import multer, { MulterError } from 'multer';
import { Role } from '@prisma/client';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate';
import { customCommissionLimiter } from '../config/rateLimit';
import { AppError } from '../utils/AppError';
import { HTTP_STATUS } from '../constants/httpStatus';
import { customCommissionController } from '../controllers/customCommission.controller';
import {
  createCustomCommissionSchema,
  adminListCustomCommissionsSchema,
  adminUpdateCustomCommissionSchema,
} from '../validators/customCommission.validator';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB per reference image
const MAX_FILES = 5;

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
];

const commissionUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_FILES,
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new AppError(
          `Unsupported image format "${file.mimetype}". Allowed formats: JPEG, PNG, WEBP, GIF, AVIF.`,
          HTTP_STATUS.BAD_REQUEST,
          'INVALID_FILE_TYPE'
        ) as any
      );
    }
  },
});

function handleCommissionMulterError(err: any, _req: Request, _res: Response, next: NextFunction) {
  if (err instanceof MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return next(
        new AppError(
          'Each reference image must be 5 MB or smaller.',
          HTTP_STATUS.BAD_REQUEST,
          'FILE_TOO_LARGE'
        )
      );
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return next(
        new AppError(
          `You may attach a maximum of ${MAX_FILES} reference images.`,
          HTTP_STATUS.BAD_REQUEST,
          'TOO_MANY_FILES'
        )
      );
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return next(
        new AppError(
          `Unexpected upload field "${err.field}". Use "referenceImages".`,
          HTTP_STATUS.BAD_REQUEST,
          'UNEXPECTED_FIELD'
        )
      );
    }
    return next(new AppError(err.message, HTTP_STATUS.BAD_REQUEST, 'UPLOAD_ERROR'));
  }
  return next(err);
}

// ── Public & Authenticated Customer Router ────────────────────────────────────
// Mounted at /api/v1/custom-commissions
export const publicCustomCommissionRouter = Router();

publicCustomCommissionRouter.post(
  '/',
  customCommissionLimiter,
  optionalAuth,
  commissionUpload.array('referenceImages', MAX_FILES),
  handleCommissionMulterError,
  validate(createCustomCommissionSchema),
  customCommissionController.create
);

publicCustomCommissionRouter.get('/my', requireAuth, customCommissionController.listMine);
publicCustomCommissionRouter.get('/my/:id', requireAuth, customCommissionController.getMineById);

// ── Admin Router ──────────────────────────────────────────────────────────────
// Mounted at /api/v1/admin/custom-commissions
export const adminCustomCommissionRouter = Router();

adminCustomCommissionRouter.use(requireAuth, requireRole(Role.ADMIN));

adminCustomCommissionRouter.get(
  '/',
  validate(adminListCustomCommissionsSchema),
  customCommissionController.adminList
);
adminCustomCommissionRouter.get('/:id', customCommissionController.adminGetById);
adminCustomCommissionRouter.patch(
  '/:id',
  validate(adminUpdateCustomCommissionSchema),
  customCommissionController.adminUpdate
);
