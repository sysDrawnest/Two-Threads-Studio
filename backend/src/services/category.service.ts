import { AppError } from '../utils/AppError';
import { HTTP_STATUS } from '../constants/httpStatus';
import { categoryRepository } from '../repositories/category.repository';
import type { CreateCategoryDto, UpdateCategoryDto } from '../validators/category.validator';
import { generateSlug } from '../utils/slug';
import { cacheService } from './cache.service';

export const categoryService = {
  getAll: async () => {
    const cached = cacheService.get<any[]>('categories:all');
    if (cached) return cached;
    const categories = await categoryRepository.findAll();
    cacheService.set('categories:all', categories, 600);
    return categories;
  },

  getAllAdmin: async () => {
    return categoryRepository.findAllAdmin();
  },

  getBySlug: async (slug: string) => {
    const category = await categoryRepository.findBySlug(slug);
    if (!category) {
      throw new AppError('Category not found', HTTP_STATUS.NOT_FOUND);
    }
    return category;
  },

  create: async (dto: CreateCategoryDto) => {
    const slug = generateSlug(dto.name);
    const exists = await categoryRepository.slugExists(slug);
    if (exists) {
      throw new AppError(
        `A category with the name "${dto.name}" already exists`,
        HTTP_STATUS.CONFLICT
      );
    }

    if (dto.parentId) {
      const parent = await categoryRepository.findById(dto.parentId);
      if (!parent) {
        throw new AppError('Parent category not found', HTTP_STATUS.NOT_FOUND);
      }
    }

    const created = await categoryRepository.create(dto);
    cacheService.flushByPrefix('categories:');
    cacheService.flushByPrefix('products:');
    return created;
  },

  update: async (id: string, dto: UpdateCategoryDto) => {
    const existing = await categoryRepository.findById(id);
    if (!existing) {
      throw new AppError('Category not found', HTTP_STATUS.NOT_FOUND);
    }

    if (dto.parentId !== undefined && dto.parentId !== null) {
      if (dto.parentId === id) {
        throw new AppError('A category cannot be its own parent', HTTP_STATUS.BAD_REQUEST);
      }
      const parent = await categoryRepository.findById(dto.parentId);
      if (!parent) {
        throw new AppError('Parent category not found', HTTP_STATUS.NOT_FOUND);
      }
    }

    // Check slug collision if name changed
    if (dto.name && dto.name !== existing.name) {
      const newSlug = generateSlug(dto.name);
      const slugTaken = await categoryRepository.slugExists(newSlug, id);
      if (slugTaken) {
        throw new AppError(
          `A category with the name "${dto.name}" already exists`,
          HTTP_STATUS.CONFLICT
        );
      }
    }

    const updated = await categoryRepository.update(id, dto);
    cacheService.flushByPrefix('categories:');
    cacheService.flushByPrefix('products:');
    return updated;
  },

  toggleActive: async (id: string) => {
    const existing = await categoryRepository.findById(id);
    if (!existing) {
      throw new AppError('Category not found', HTTP_STATUS.NOT_FOUND);
    }
    const updated = await categoryRepository.update(id, { isActive: !existing.isActive });
    cacheService.flushByPrefix('categories:');
    cacheService.flushByPrefix('products:');
    return updated;
  },

  delete: async (id: string) => {
    const existing = await categoryRepository.findById(id);
    if (!existing) {
      throw new AppError('Category not found', HTTP_STATUS.NOT_FOUND);
    }
    const hasProducts = await categoryRepository.hasProducts(id);
    if (hasProducts) {
      throw new AppError(
        'Cannot delete category: one or more products are currently assigned to it',
        HTTP_STATUS.BAD_REQUEST
      );
    }
    const deleted = await categoryRepository.delete(id);
    cacheService.flushByPrefix('categories:');
    cacheService.flushByPrefix('products:');
    return deleted;
  },
};
