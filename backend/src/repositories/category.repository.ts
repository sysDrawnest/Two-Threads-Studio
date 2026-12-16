import { Prisma } from '@prisma/client';
import prisma from '../prisma';
import type { CreateCategoryDto, UpdateCategoryDto } from '../validators/category.validator';
import { generateSlug } from '../utils/slug';

const categoryInclude = {
  parent: { select: { id: true, name: true, slug: true, department: true } },
  children: {
    where: { isActive: true },
    orderBy: [{ sortOrder: 'asc' as const }, { name: 'asc' as const }],
    select: { id: true, name: true, slug: true, department: true, productTypeHint: true, isActive: true },
  },
  _count: { select: { products: { where: { status: 'ACTIVE' as const } } } },
} satisfies Prisma.CategoryInclude;

const adminCategoryInclude = {
  parent: { select: { id: true, name: true, slug: true, department: true } },
  children: {
    orderBy: [{ sortOrder: 'asc' as const }, { name: 'asc' as const }],
    select: { id: true, name: true, slug: true, department: true, productTypeHint: true, isActive: true },
  },
  _count: { select: { products: true } },
} satisfies Prisma.CategoryInclude;

export const categoryRepository = {
  findAll: async () => {
    return prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: categoryInclude,
    });
  },

  findAllAdmin: async () => {
    return prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: adminCategoryInclude,
    });
  },

  findBySlug: async (slug: string) => {
    return prisma.category.findUnique({
      where: { slug },
      include: categoryInclude,
    });
  },

  findById: async (id: string) => {
    return prisma.category.findUnique({
      where: { id },
      include: adminCategoryInclude,
    });
  },

  slugExists: async (slug: string, excludeId?: string): Promise<boolean> => {
    const cat = await prisma.category.findUnique({ where: { slug }, select: { id: true } });
    if (!cat) return false;
    if (excludeId && cat.id === excludeId) return false;
    return true;
  },

  create: async (dto: CreateCategoryDto) => {
    const slug = generateSlug(dto.name);
    return prisma.category.create({
      data: {
        name: dto.name,
        slug,
        description: dto.description ?? undefined,
        image: dto.image ?? undefined,
        department: dto.department ?? 'OTHER',
        parentId: dto.parentId ?? null,
        productTypeHint: dto.productTypeHint ?? undefined,
        attributeSchema: dto.attributeSchema
          ? (dto.attributeSchema as unknown as Prisma.InputJsonValue)
          : undefined,
        isActive: dto.isActive ?? true,
        sortOrder: dto.sortOrder ?? 0,
      },
      include: adminCategoryInclude,
    });
  },

  update: async (id: string, dto: UpdateCategoryDto) => {
    const updateData: Prisma.CategoryUpdateInput = {};

    if (dto.name !== undefined) {
      updateData.name = dto.name;
      updateData.slug = generateSlug(dto.name);
    }
    if (dto.description !== undefined) updateData.description = dto.description;
    if (dto.image !== undefined) updateData.image = dto.image;
    if (dto.department !== undefined) updateData.department = dto.department;
    if (dto.parentId !== undefined) {
      updateData.parent = dto.parentId ? { connect: { id: dto.parentId } } : { disconnect: true };
    }
    if (dto.productTypeHint !== undefined) updateData.productTypeHint = dto.productTypeHint;
    if (dto.attributeSchema !== undefined) {
      updateData.attributeSchema = dto.attributeSchema
        ? (dto.attributeSchema as unknown as Prisma.InputJsonValue)
        : Prisma.DbNull;
    }
    if (dto.isActive !== undefined) updateData.isActive = dto.isActive;
    if (dto.sortOrder !== undefined) updateData.sortOrder = dto.sortOrder;

    return prisma.category.update({
      where: { id },
      data: updateData,
      include: adminCategoryInclude,
    });
  },

  hasProducts: async (id: string): Promise<boolean> => {
    const count = await prisma.product.count({
      where: {
        OR: [
          { categoryId: id },
          { secondaryCategories: { some: { categoryId: id } } },
        ],
      },
    });
    return count > 0;
  },

  delete: async (id: string) => {
    return prisma.category.delete({ where: { id } });
  },
};
