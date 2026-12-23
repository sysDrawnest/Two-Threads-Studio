import crypto from 'crypto';
import prisma from '../prisma';
import {
  CustomCommission,
  CustomCommissionCategory,
  CustomCommissionStatus,
  CustomFulfilmentMethod,
  CustomServiceType,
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

export const SERVICE_TYPE_LABELS: Record<CustomServiceType, string> = {
  PERSONALISED_GARMENT: 'Personalised Garments',
  TEXTILE_GIFT_ACCESSORY: 'Textile Gifts & Accessories',
  DIY_KIT: 'DIY Embroidery Kits',
};

export const FULFILMENT_METHOD_LABELS: Record<CustomFulfilmentMethod, string> = {
  STUDIO_VISIT: 'Studio Visit',
  STUDIO_SOURCED_ONLINE: 'Online — Studio-Sourced',
  DIY_KIT: 'DIY Kit Enquiry',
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
  email?: string | null;
  phone: string;
  interest?: string | null;
  serviceType?: CustomServiceType;
  fulfilmentMethod?: CustomFulfilmentMethod;
  category?: CustomCommissionCategory;
  description?: string;
  dimensions?: string;
  colorPalette?: string;
  quantity: number;
  budgetRange?: string;
  desiredCompletionDate?: string;

  // Garment-specific fields
  garmentType?: string;
  garmentSize?: string;
  garmentColor?: string;
  fitPreference?: string;
  fabricPreference?: string;
  embroideryStyle?: string;
  embroideryPlacement?: string;
  embroideryDimensions?: string;
  threadColors?: string;

  // Personalisation & Textile Gift fields
  personalisationText?: string;
  textileItemType?: string;
  giftOccasion?: string;

  // DIY Kit specs
  diyKitSpecs?: {
    preferredDesign?: string;
    hoopSize?: string;
    colorPalette?: string;
    skillLevel?: string;
    additionalRequirements?: string;
  };
  diyPreferredDesign?: string;
  diyHoopSize?: string;
  diyColorPalette?: string;
  diySkillLevel?: string;
  diyAdditionalRequirements?: string;

  // Studio visit preferences
  preferredVisitDate?: string;
  preferredVisitTime?: string;
  visitNotes?: string;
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

function inferLegacyCategory(input: CreateCustomCommissionInput): CustomCommissionCategory {
  if (input.category) return input.category;
  if (input.serviceType === CustomServiceType.PERSONALISED_GARMENT) {
    return CustomCommissionCategory.EMBROIDERY_ARTWORK;
  }
  if (input.serviceType === CustomServiceType.DIY_KIT) {
    return CustomCommissionCategory.PERSONALISED_HOOP;
  }
  const item = (input.textileItemType || '').toLowerCase();
  const occasion = (input.giftOccasion || '').toLowerCase();
  if (item.includes('wedding') || occasion.includes('wedding')) {
    return CustomCommissionCategory.WEDDING_GIFT;
  }
  if (item.includes('corporate') || occasion.includes('corporate')) {
    return CustomCommissionCategory.CORPORATE_BULK;
  }
  if (item.includes('decor') || item.includes('hoop')) {
    return CustomCommissionCategory.TEXTILE_DECOR;
  }
  return CustomCommissionCategory.OTHER;
}

/**
 * Strips ALL admin-only internal & garment sourcing fields before returning to customers.
 */
function sanitizeForCustomer(commission: CustomCommission) {
  const {
    adminNotes: _adminNotes,
    garmentSourcingStatus: _sourcingStatus,
    sourcingNotes: _sourcingNotes,
    supplierDetails: _supplierDetails,
    estimatedGarmentCost: _estimatedCost,
    ...publicFields
  } = commission;

  return {
    ...publicFields,
    categoryLabel: commission.interest
      ? null
      : COMMISSION_CATEGORY_LABELS[commission.category] || commission.category,
    serviceTypeLabel: commission.interest
      ? null
      : SERVICE_TYPE_LABELS[commission.serviceType] || commission.serviceType,
    fulfilmentMethodLabel: commission.interest
      ? null
      : FULFILMENT_METHOD_LABELS[commission.fulfilmentMethod] || commission.fulfilmentMethod,
  };
}

function formatForAdmin(commission: CustomCommission & { user?: any }) {
  return {
    ...commission,
    estimatedGarmentCost:
      commission.estimatedGarmentCost !== null && commission.estimatedGarmentCost !== undefined
        ? Number(commission.estimatedGarmentCost)
        : null,
    categoryLabel: commission.interest
      ? null
      : COMMISSION_CATEGORY_LABELS[commission.category] || commission.category,
    serviceTypeLabel: commission.interest
      ? null
      : SERVICE_TYPE_LABELS[commission.serviceType] || commission.serviceType,
    fulfilmentMethodLabel: commission.interest
      ? null
      : FULFILMENT_METHOD_LABELS[commission.fulfilmentMethod] || commission.fulfilmentMethod,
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

    const isSimpleEnquiry = Boolean(input.interest) || !input.serviceType;
    const serviceType = input.serviceType || CustomServiceType.TEXTILE_GIFT_ACCESSORY;
    const fulfilmentMethod =
      serviceType === CustomServiceType.DIY_KIT
        ? CustomFulfilmentMethod.DIY_KIT
        : input.fulfilmentMethod || CustomFulfilmentMethod.STUDIO_SOURCED_ONLINE;

    const category = isSimpleEnquiry ? CustomCommissionCategory.OTHER : inferLegacyCategory(input);
    const desiredDate = input.desiredCompletionDate ? new Date(input.desiredCompletionDate) : null;
    const visitDate =
      !isSimpleEnquiry && fulfilmentMethod === CustomFulfilmentMethod.STUDIO_VISIT && input.preferredVisitDate
        ? new Date(input.preferredVisitDate)
        : null;

    const diyKitSpecs =
      !isSimpleEnquiry && serviceType === CustomServiceType.DIY_KIT
        ? {
            preferredDesign: input.diyKitSpecs?.preferredDesign || input.diyPreferredDesign || null,
            hoopSize: input.diyKitSpecs?.hoopSize || input.diyHoopSize || input.dimensions || null,
            colorPalette:
              input.diyKitSpecs?.colorPalette || input.diyColorPalette || input.colorPalette || null,
            skillLevel: input.diyKitSpecs?.skillLevel || input.diySkillLevel || null,
            additionalRequirements:
              input.diyKitSpecs?.additionalRequirements || input.diyAdditionalRequirements || null,
          }
        : null;

    const normalizedDimensions =
      input.dimensions ||
      input.embroideryDimensions ||
      diyKitSpecs?.hoopSize ||
      null;

    const normalizedPalette =
      input.colorPalette ||
      input.threadColors ||
      diyKitSpecs?.colorPalette ||
      null;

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
            email: input.email ? input.email.trim() : null,
            phone: input.phone,
            interest: input.interest || null,
            serviceType,
            fulfilmentMethod,
            category,
            description: input.description || '',
            dimensions: normalizedDimensions,
            colorPalette: normalizedPalette,
            quantity: input.quantity ?? 1,
            budgetRange: input.budgetRange || null,
            desiredCompletionDate: desiredDate,
            referenceImages: uploadedImages as unknown as Prisma.InputJsonValue,

            garmentType:
              serviceType === CustomServiceType.PERSONALISED_GARMENT
                ? input.garmentType || null
                : null,
            garmentSize:
              serviceType === CustomServiceType.PERSONALISED_GARMENT
                ? input.garmentSize || null
                : null,
            garmentColor:
              serviceType === CustomServiceType.PERSONALISED_GARMENT
                ? input.garmentColor || null
                : null,
            fitPreference:
              serviceType === CustomServiceType.PERSONALISED_GARMENT
                ? input.fitPreference || null
                : null,
            fabricPreference:
              serviceType === CustomServiceType.PERSONALISED_GARMENT
                ? input.fabricPreference || null
                : null,
            embroideryStyle:
              serviceType !== CustomServiceType.DIY_KIT
                ? input.embroideryStyle || null
                : null,
            embroideryPlacement:
              serviceType === CustomServiceType.PERSONALISED_GARMENT
                ? input.embroideryPlacement || null
                : null,
            embroideryDimensions:
              serviceType === CustomServiceType.PERSONALISED_GARMENT
                ? input.embroideryDimensions || null
                : null,
            threadColors:
              serviceType !== CustomServiceType.DIY_KIT
                ? input.threadColors || null
                : null,

            personalisationText:
              serviceType !== CustomServiceType.DIY_KIT
                ? input.personalisationText || null
                : null,
            textileItemType:
              serviceType === CustomServiceType.TEXTILE_GIFT_ACCESSORY
                ? input.textileItemType || null
                : null,
            giftOccasion:
              serviceType === CustomServiceType.TEXTILE_GIFT_ACCESSORY
                ? input.giftOccasion || null
                : null,

            diyKitSpecs: diyKitSpecs
              ? (diyKitSpecs as unknown as Prisma.InputJsonValue)
              : Prisma.JsonNull,

            preferredVisitDate: visitDate,
            preferredVisitTime:
              fulfilmentMethod === CustomFulfilmentMethod.STUDIO_VISIT
                ? input.preferredVisitTime || null
                : null,
            visitNotes:
              fulfilmentMethod === CustomFulfilmentMethod.STUDIO_VISIT
                ? input.visitNotes || null
                : null,

            status: CustomCommissionStatus.SUBMITTED,
            garmentSourcingStatus:
              !isSimpleEnquiry && fulfilmentMethod === CustomFulfilmentMethod.STUDIO_SOURCED_ONLINE
                ? 'PENDING_AVAILABILITY_CHECK'
                : null,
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
    const isSimple = Boolean(created.interest);
    const categoryLabel = isSimple
      ? created.interest!
      : COMMISSION_CATEGORY_LABELS[created.category] || created.category;
    const serviceTypeLabel = isSimple
      ? created.interest!
      : SERVICE_TYPE_LABELS[created.serviceType] || created.serviceType;
    const fulfilmentMethodLabel = isSimple
      ? 'Not specified yet'
      : FULFILMENT_METHOD_LABELS[created.fulfilmentMethod] || created.fulfilmentMethod;

    const emailPayload = {
      referenceNumber: created.referenceNumber,
      fullName: created.fullName,
      email: created.email,
      phone: created.phone,
      interest: created.interest,
      serviceType: created.serviceType,
      serviceTypeLabel,
      fulfilmentMethod: created.fulfilmentMethod,
      fulfilmentMethodLabel,
      categoryLabel,
      description: created.description,
      dimensions: created.dimensions,
      colorPalette: created.colorPalette,
      quantity: created.quantity,
      budgetRange: created.budgetRange,
      desiredCompletionDate: created.desiredCompletionDate,
      referenceImageCount: uploadedImages.length,
      createdAt: created.createdAt,
      garmentType: created.garmentType,
      garmentSize: created.garmentSize,
      garmentColor: created.garmentColor,
      fitPreference: created.fitPreference,
      fabricPreference: created.fabricPreference,
      embroideryStyle: created.embroideryStyle,
      embroideryPlacement: created.embroideryPlacement,
      embroideryDimensions: created.embroideryDimensions,
      threadColors: created.threadColors,
      textileItemType: created.textileItemType,
      personalisationText: created.personalisationText,
      giftOccasion: created.giftOccasion,
      diyKitSpecs: created.diyKitSpecs as any,
      preferredVisitDate: created.preferredVisitDate,
      preferredVisitTime: created.preferredVisitTime,
      visitNotes: created.visitNotes,
    };

    if (created.email) {
      try {
        const customerEmailRes = await emailService.sendCustomCommissionConfirmation(emailPayload);
        emailSent = Boolean(customerEmailRes?.success);
      } catch (err: any) {
        logger.error(
          { err: err?.message, commissionId: created.id },
          '[CustomCommission] Failed to send customer confirmation email'
        );
      }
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
    serviceType?: CustomServiceType;
    fulfilmentMethod?: CustomFulfilmentMethod;
    garmentType?: string;
    textileItemType?: string;
    search?: string;
  }) => {
    const where: Prisma.CustomCommissionWhereInput = {};

    if (params.status) where.status = params.status;
    if (params.category) where.category = params.category;
    if (params.serviceType) where.serviceType = params.serviceType;
    if (params.fulfilmentMethod) where.fulfilmentMethod = params.fulfilmentMethod;
    if (params.garmentType) {
      where.garmentType = { contains: params.garmentType, mode: 'insensitive' };
    }
    if (params.textileItemType) {
      where.textileItemType = { contains: params.textileItemType, mode: 'insensitive' };
    }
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
      commissions: items.map(formatForAdmin),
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

    return formatForAdmin(commission);
  },

  adminUpdateCommission: async (
    id: string,
    data: {
      status?: CustomCommissionStatus;
      adminNotes?: string | null;
      garmentSourcingStatus?: string | null;
      sourcingNotes?: string | null;
      supplierDetails?: string | null;
      estimatedGarmentCost?: number | null;
    }
  ) => {
    const existing = await prisma.customCommission.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Commission request not found.', HTTP_STATUS.NOT_FOUND, 'NOT_FOUND');
    }

    const updateData: Prisma.CustomCommissionUpdateInput = {};
    if (data.status !== undefined) updateData.status = data.status;
    if (data.adminNotes !== undefined) updateData.adminNotes = data.adminNotes;
    if (data.garmentSourcingStatus !== undefined)
      updateData.garmentSourcingStatus = data.garmentSourcingStatus;
    if (data.sourcingNotes !== undefined) updateData.sourcingNotes = data.sourcingNotes;
    if (data.supplierDetails !== undefined) updateData.supplierDetails = data.supplierDetails;
    if (data.estimatedGarmentCost !== undefined) {
      updateData.estimatedGarmentCost =
        data.estimatedGarmentCost === null ? null : new Prisma.Decimal(data.estimatedGarmentCost);
    }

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

    return formatForAdmin(updated);
  },
};
