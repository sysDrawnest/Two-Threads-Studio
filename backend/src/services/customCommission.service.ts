import crypto from 'crypto';
import prisma from '../prisma';
import {
  CustomCommission,
  CustomCommissionCategory,
  CustomCommissionStatus,
  Prisma,
} from '@prisma/client';
import { AppError } from '../utils/AppError';
import { HTTP_STATUS } from '../constants/httpStatus';
import { uploadService, isValidImageMagicBytes } from './upload.service';
import { emailService } from '../email/email.service';
import logger from '../lib/logger';

export const COMMISSION_CATEGORY_LABELS: Record<CustomCommissionCategory, string> = {
  EMBROIDERY_ARTWORK: 'Embroidery Artwork',
  PERSONALISED_HOOP: 'Personalised Hoop',
  TEXTILE_DECOR: 'Textile Décor',
  WEDDING_GIFT: 'Wedding Gift',
  CORPORATE_BULK: 'Corporate / Bulk Commission',
  OTHER: 'Other',
};

export interface VerifiedReferenceImage {
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  provider: 'cloudinary' | 'local';
}

export interface CreateCustomCommissionInput {
  fullName: string;
  email: string;
  phone: string;
  category: CustomCommissionCategory;
  description: string;
  dimensions: string;
  colorPalette: string;
  quantity: number;
  budgetRange?: string;
  desiredCompletionDate?: string;
}

const MAX_REFERENCE_IMAGES = 5;
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB per image

function generateCandidateReferenceNumber(): string {
  const now = new Date();
  const yy = String(now.getUTCFullYear()).slice(-2);
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TTC-${yy}${mm}${dd}-${suffix}`;
}

function sanitizeForCustomer(commission: CustomCommission) {
  const { adminNotes: _omitted, ...publicFields } = commission;
  return {
    ...publicFields,
    categoryLabel: COMMISSION_CATEGORY_LABELS[commission.category] || commission.category,
  };
}

export const customCommissionService = {
  createCommission: async (
    input: CreateCustomCommissionInput,
    files: Express.Multer.File[] = [],
    userId?: string
  ) => {
    if (files.length > MAX_REFERENCE_IMAGES) {
      throw new AppError(
        `You can attach up to ${MAX_REFERENCE_IMAGES} reference images.`,
        HTTP_STATUS.BAD_REQUEST,
        'TOO_MANY_FILES'
      );
    }

    // Validate buffer size & magic bytes strictly on server before uploading
    for (const file of files) {
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        throw new AppError(
          `Image "${file.originalname}" exceeds the 5 MB maximum size limit.`,
          HTTP_STATUS.BAD_REQUEST,
          'FILE_TOO_LARGE'
        );
      }
      if (!isValidImageMagicBytes(file.buffer, file.mimetype)) {
        throw new AppError(
          `File "${file.originalname}" does not appear to be a valid image.`,
          HTTP_STATUS.BAD_REQUEST,
          'INVALID_FILE_CONTENT'
        );
      }
    }

    // Upload verified buffers through the existing upload pipeline
    const uploadedImages: VerifiedReferenceImage[] = [];
    for (const file of files) {
      const uploaded = await uploadService.uploadFile(file, 'two-threads-studio/commissions');
      uploadedImages.push({
        url: uploaded.url,
        filename: uploaded.filename,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        provider: uploaded.provider,
      });
    }

    const desiredDate = input.desiredCompletionDate ? new Date(input.desiredCompletionDate) : null;

    // Persist with retry in the rare event of referenceNumber collision
    let created: CustomCommission | null = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const referenceNumber = generateCandidateReferenceNumber();
      try {
        created = await prisma.customCommission.create({
          data: {
            referenceNumber,
            userId: userId || null,
            fullName: input.fullName,
            email: input.email,
            phone: input.phone,
            category: input.category,
            description: input.description,
            dimensions: input.dimensions,
            colorPalette: input.colorPalette,
            quantity: input.quantity,
            budgetRange: input.budgetRange || null,
            desiredCompletionDate: desiredDate,
            referenceImages: uploadedImages as unknown as Prisma.InputJsonValue,
            status: CustomCommissionStatus.SUBMITTED,
          },
        });
        break;
      } catch (err: any) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
          continue;
        }
        throw err;
      }
    }

    if (!created) {
      throw new AppError(
        'Could not generate a unique commission reference. Please try again.',
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }

    // Dispatch emails non-blockingly — never fail/lose a saved request if email fails
    let emailSent = false;
    const categoryLabel = COMMISSION_CATEGORY_LABELS[created.category] || created.category;
    const emailPayload = {
      referenceNumber: created.referenceNumber,
      fullName: created.fullName,
      email: created.email,
      phone: created.phone,
      categoryLabel,
      description: created.description,
      dimensions: created.dimensions,
      colorPalette: created.colorPalette,
      quantity: created.quantity,
      budgetRange: created.budgetRange,
      desiredCompletionDate: created.desiredCompletionDate,
      referenceImageCount: uploadedImages.length,
      createdAt: created.createdAt,
    };

    try {
      const customerEmailRes = await emailService.sendCustomCommissionConfirmation(emailPayload);
      emailSent = Boolean(customerEmailRes?.success);
    } catch (err: any) {
      logger.error(
        { err: err?.message, commissionId: created.id },
        '[CustomCommission] Failed to send customer confirmation email'
      );
    }

    try {
      await emailService.sendAdminCustomCommissionNotification(emailPayload);
    } catch (err: any) {
      logger.warn(
        { err: err?.message, commissionId: created.id },
        '[CustomCommission] Failed to send admin notification email'
      );
    }

    return {
      commission: sanitizeForCustomer(created),
      emailSent,
    };
  },

  listCustomerCommissions: async (userId: string) => {
    const items = await prisma.customCommission.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return items.map(sanitizeForCustomer);
  },

  getCustomerCommissionById: async (id: string, userId: string) => {
    const commission = await prisma.customCommission.findUnique({
      where: { id },
    });

    if (!commission) {
      throw new AppError('Commission request not found.', HTTP_STATUS.NOT_FOUND, 'NOT_FOUND');
    }

    if (commission.userId !== userId) {
      throw new AppError(
        'You do not have permission to view this commission request.',
        HTTP_STATUS.FORBIDDEN,
        'FORBIDDEN'
      );
    }

    return sanitizeForCustomer(commission);
  },

  adminListCommissions: async (params: {
    page: number;
    limit: number;
    status?: CustomCommissionStatus;
    category?: CustomCommissionCategory;
    search?: string;
  }) => {
    const where: Prisma.CustomCommissionWhereInput = {};

    if (params.status) where.status = params.status;
    if (params.category) where.category = params.category;
    if (params.search) {
      where.OR = [
        { referenceNumber: { contains: params.search, mode: 'insensitive' } },
        { fullName: { contains: params.search, mode: 'insensitive' } },
        { email: { contains: params.search, mode: 'insensitive' } },
        { phone: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    const skip = (params.page - 1) * params.limit;

    const [items, total] = await Promise.all([
      prisma.customCommission.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: params.limit,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      }),
      prisma.customCommission.count({ where }),
    ]);

    return {
      commissions: items.map((c) => ({
        ...c,
        categoryLabel: COMMISSION_CATEGORY_LABELS[c.category] || c.category,
      })),
      pagination: {
        page: params.page,
        limit: params.limit,
        total,
        totalPages: Math.ceil(total / params.limit),
      },
    };
  },

  adminGetCommissionById: async (id: string) => {
    const commission = await prisma.customCommission.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    if (!commission) {
      throw new AppError('Commission request not found.', HTTP_STATUS.NOT_FOUND, 'NOT_FOUND');
    }

    return {
      ...commission,
      categoryLabel: COMMISSION_CATEGORY_LABELS[commission.category] || commission.category,
    };
  },

  adminUpdateCommission: async (
    id: string,
    data: { status?: CustomCommissionStatus; adminNotes?: string | null }
  ) => {
    const existing = await prisma.customCommission.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Commission request not found.', HTTP_STATUS.NOT_FOUND, 'NOT_FOUND');
    }

    const updateData: Prisma.CustomCommissionUpdateInput = {};
    if (data.status !== undefined) updateData.status = data.status;
    if (data.adminNotes !== undefined) updateData.adminNotes = data.adminNotes;

    const updated = await prisma.customCommission.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    return {
      ...updated,
      categoryLabel: COMMISSION_CATEGORY_LABELS[updated.category] || updated.category,
    };
  },
};
