import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  CreateInstitutionInput,
  UpdateInstitutionInput,
} from './institution.schemas.js';
import {
  INSTITUTION_SLUG_PATTERN,
  slugifyInstitutionName,
} from './institution-slug.util.js';
import { PrismaService } from '../prisma/prisma.service.js';

const INSTITUTION_SELECT = {
  id: true,
  name: true,
  slug: true,
  address: true,
  city: true,
  description: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

@Injectable()
export class InstitutionsService {
  constructor(private readonly prisma: PrismaService) {}

  findActiveOptions() {
    return this.prisma.institution.findMany({
      where: { isActive: true },
      select: { id: true, name: true, city: true },
      orderBy: { name: 'asc' },
    });
  }

  listForAdmin() {
    return this.prisma.institution.findMany({
      select: INSTITUTION_SELECT,
      orderBy: { name: 'asc' },
    });
  }

  async findOneForAdmin(id: string) {
    const institution = await this.prisma.institution.findUnique({
      where: { id },
      select: INSTITUTION_SELECT,
    });
    if (!institution) {
      throw new NotFoundException({
        code: 'INSTITUTION_NOT_FOUND',
        message: 'Institusi tidak ditemukan.',
      });
    }
    return institution;
  }

  async create(input: CreateInstitutionInput, actorId: string) {
    const slug = this.resolveSlug(input.slug, input.name);
    await this.ensureNameAvailable(input.name);
    await this.ensureSlugAvailable(slug);

    try {
      return await this.prisma.$transaction(async (tx) => {
        const institution = await tx.institution.create({
          data: {
            name: input.name,
            slug,
            address: input.address,
            city: input.city,
            description: input.description,
            isActive: input.isActive ?? true,
          },
          select: INSTITUTION_SELECT,
        });
        await tx.auditLog.create({
          data: {
            actorId,
            action: 'institution.created',
            entityType: 'institution',
            entityId: institution.id,
            metadata: {
              slug: institution.slug,
              isActive: institution.isActive,
            },
          },
        });
        return institution;
      });
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw this.slugTaken();
      }
      throw error;
    }
  }

  async update(id: string, input: UpdateInstitutionInput, actorId: string) {
    if (Object.keys(input).length === 0) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Tidak ada perubahan yang dikirim.',
        fieldErrors: { form: ['Kirim minimal satu field untuk diubah.'] },
      });
    }

    const existing = await this.findOneForAdmin(id);
    const data: {
      name?: string;
      slug?: string;
      address?: string;
      city?: string;
      description?: string;
      isActive?: boolean;
    } = {};
    const changedFields: string[] = [];

    if (input.name !== undefined && input.name !== existing.name) {
      await this.ensureNameAvailable(input.name, id);
      data.name = input.name;
      changedFields.push('name');
    }

    if (input.slug !== undefined) {
      const slug = this.resolveSlug(
        input.slug,
        input.name ?? existing.name,
      );
      if (slug !== existing.slug) {
        await this.ensureSlugAvailable(slug, id);
        data.slug = slug;
        changedFields.push('slug');
      }
    } else if (input.name !== undefined && input.name !== existing.name) {
      const slug = this.resolveSlug(undefined, input.name);
      if (slug !== existing.slug) {
        await this.ensureSlugAvailable(slug, id);
        data.slug = slug;
        changedFields.push('slug');
      }
    }

    if (input.address !== undefined && input.address !== existing.address) {
      data.address = input.address;
      changedFields.push('address');
    }
    if (input.city !== undefined && input.city !== existing.city) {
      data.city = input.city;
      changedFields.push('city');
    }
    if (
      input.description !== undefined &&
      input.description !== existing.description
    ) {
      data.description = input.description;
      changedFields.push('description');
    }
    if (input.isActive !== undefined && input.isActive !== existing.isActive) {
      data.isActive = input.isActive;
      changedFields.push('isActive');
    }

    if (changedFields.length === 0) {
      return existing;
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const institution = await tx.institution.update({
          where: { id },
          data,
          select: INSTITUTION_SELECT,
        });
        await tx.auditLog.create({
          data: {
            actorId,
            action: 'institution.updated',
            entityType: 'institution',
            entityId: institution.id,
            metadata: { fields: changedFields },
          },
        });
        return institution;
      });
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw this.slugTaken();
      }
      throw error;
    }
  }

  private resolveSlug(slug: string | undefined, name: string): string {
    const candidate = slug?.trim().toLowerCase() || slugifyInstitutionName(name);
    if (!candidate || !INSTITUTION_SLUG_PATTERN.test(candidate)) {
      throw new BadRequestException({
        code: 'INVALID_SLUG',
        message: 'Slug institusi tidak valid.',
        fieldErrors: {
          slug: [
            'Slug wajib diisi atau dibentuk dari nama institusi dengan huruf kecil, angka, dan tanda hubung.',
          ],
        },
      });
    }
    return candidate;
  }

  private async ensureNameAvailable(
    name: string,
    excludeId?: string,
  ): Promise<void> {
    const existing = await this.prisma.institution.findFirst({
      where: {
        name: { equals: name, mode: 'insensitive' },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException({
        code: 'INSTITUTION_NAME_TAKEN',
        message:
          'Nama institusi sudah terdaftar. Gunakan nama pembeda atau periksa daftar institusi.',
        fieldErrors: {
          name: ['Nama institusi sudah digunakan oleh institusi lain.'],
        },
      });
    }
  }

  private async ensureSlugAvailable(
    slug: string,
    excludeId?: string,
  ): Promise<void> {
    const existing = await this.prisma.institution.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (existing && existing.id !== excludeId) {
      throw this.slugTaken();
    }
  }

  private slugTaken(): ConflictException {
    return new ConflictException({
      code: 'INSTITUTION_SLUG_TAKEN',
      message: 'Slug institusi sudah dipakai.',
      fieldErrors: { slug: ['Slug sudah dipakai institusi lain.'] },
    });
  }

  private isUniqueConstraintError(error: unknown): boolean {
    if (typeof error !== 'object' || error === null || !('code' in error)) {
      return false;
    }
    return error.code === 'P2002';
  }
}
