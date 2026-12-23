import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { successResponse } from '../utils/response';
import { HTTP_STATUS } from '../constants/httpStatus';
import { AppError } from '../utils/AppError';
import { customCommissionService } from '../services/customCommission.service';

export const customCommissionController = {
  create: catchAsync(async (req: Request, res: Response) => {
    const files = (req.files as Express.Multer.File[]) || [];
    const userId = req.user?.id;
    const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';

    if (!description && files.length === 0) {
      throw new AppError(
        'Please write a few words about your idea or add at least one photo.',
        HTTP_STATUS.BAD_REQUEST,
        'DESCRIPTION_OR_IMAGE_REQUIRED'
      );
    }

    const result = await customCommissionService.createCommission(
      { ...req.body, description },
      files,
      userId
    );

    return successResponse(
      res,
      result,
      'Your custom commission request has been submitted for studio review.',
      HTTP_STATUS.CREATED
    );
  }),

  listMine: catchAsync(async (req: Request, res: Response) => {
    const commissions = await customCommissionService.listCustomerCommissions(req.user!.id);
    return successResponse(res, { commissions }, 'Commission requests retrieved successfully');
  }),

  getMineById: catchAsync(async (req: Request, res: Response) => {
    const commission = await customCommissionService.getCustomerCommissionById(
      String(req.params.id),
      req.user!.id
    );
    return successResponse(res, { commission }, 'Commission request retrieved successfully');
  }),

  adminList: catchAsync(async (req: Request, res: Response) => {
    const {
      page,
      limit,
      status,
      category,
      serviceType,
      fulfilmentMethod,
      garmentType,
      textileItemType,
      search,
    } = req.query as any;
    const result = await customCommissionService.adminListCommissions({
      page: Number(page) || 1,
      limit: Number(limit) || 20,
      status,
      category,
      serviceType,
      fulfilmentMethod,
      garmentType,
      textileItemType,
      search,
    });
    return successResponse(res, result, 'Admin commission requests retrieved successfully');
  }),

  adminGetById: catchAsync(async (req: Request, res: Response) => {
    const commission = await customCommissionService.adminGetCommissionById(String(req.params.id));
    return successResponse(res, { commission }, 'Commission request retrieved successfully');
  }),

  adminUpdate: catchAsync(async (req: Request, res: Response) => {
    const commission = await customCommissionService.adminUpdateCommission(
      String(req.params.id),
      req.body
    );
    return successResponse(res, { commission }, 'Commission request updated successfully');
  }),
};
