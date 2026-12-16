import { Router } from 'express';
import { validate } from '../middleware/validate';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import {
  listCategories,
  listCategoriesAdmin,
  getCategoryBySlug,
  createCategory,
  updateCategory,
  toggleCategory,
  deleteCategory,
} from '../controllers/category.controller';
import {
  createCategorySchema,
  updateCategorySchema,
  categoryIdParamsSchema,
} from '../validators/category.validator';
import { z } from 'zod';

const router = Router();

// ─── Admin Read (must precede /:slug) ──────────────────────────────────────────
router.get(
  '/admin',
  requireAuth,
  requireRole('ADMIN'),
  listCategoriesAdmin
);

// ─── Public ────────────────────────────────────────────────────────────────────
router.get('/', listCategories);

router.get(
  '/:slug',
  validate(z.object({ params: z.object({ slug: z.string().min(1) }) })),
  getCategoryBySlug
);

// ─── Admin Mutations ───────────────────────────────────────────────────────────
router.post(
  '/',
  requireAuth,
  requireRole('ADMIN'),
  validate(createCategorySchema),
  createCategory
);

router.put(
  '/:id',
  requireAuth,
  requireRole('ADMIN'),
  validate(updateCategorySchema),
  updateCategory
);

router.patch(
  '/:id/toggle',
  requireAuth,
  requireRole('ADMIN'),
  validate(categoryIdParamsSchema),
  toggleCategory
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('ADMIN'),
  validate(categoryIdParamsSchema),
  deleteCategory
);

export default router;
