import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  CreateIndicatorInput,
  CreateZoneInput,
  SaveChecklistDraftInput,
  UpdateIndicatorInput,
  UpdateZoneInput,
} from './master-audit.schemas.js';
import { PrismaService } from '../prisma/prisma.service.js';

interface IndicatorRow {
  id: string;
  zoneId: string;
  name: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  isCritical: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface ZoneRow {
  id: string;
  name: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  indicators: IndicatorRow[];
}

interface WeightRow {
  indicatorId: string;
  zoneName: string;
  zoneDescription: string | null;
  zoneSortOrder: number;
  indicatorName: string;
  indicatorDescription: string | null;
  indicatorSortOrder: number;
  indicatorCritical: boolean;
  stage: number;
  weight: unknown;
}

interface VersionRow {
  id: string;
  versionNumber: number;
  status: string;
  notes: string | null;
  createdAt: Date;
  activatedAt: Date | null;
  weights: WeightRow[];
}

const VERSION_INCLUDE = { weights: true };
const ZONE_INCLUDE = {
  indicators: {
    orderBy: [{ sortOrder: 'asc' as const }, { name: 'asc' as const }],
  },
};

function normalizeOptionalText(value: string | undefined): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

function roundWeight(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

function mapIndicator(indicator: IndicatorRow) {
  return {
    id: indicator.id,
    zoneId: indicator.zoneId,
    name: indicator.name,
    description: indicator.description,
    sortOrder: indicator.sortOrder,
    isActive: indicator.isActive,
    isCritical: indicator.isCritical,
    createdAt: indicator.createdAt,
    updatedAt: indicator.updatedAt,
  };
}

function mapZone(zone: ZoneRow) {
  return {
    id: zone.id,
    name: zone.name,
    description: zone.description,
    sortOrder: zone.sortOrder,
    isActive: zone.isActive,
    createdAt: zone.createdAt,
    updatedAt: zone.updatedAt,
    indicators: zone.indicators.map(mapIndicator),
  };
}

function mapWeight(row: WeightRow) {
  return {
    indicatorId: row.indicatorId,
    zoneName: row.zoneName,
    zoneDescription: row.zoneDescription,
    zoneSortOrder: row.zoneSortOrder,
    indicatorName: row.indicatorName,
    indicatorDescription: row.indicatorDescription,
    indicatorSortOrder: row.indicatorSortOrder,
    isCritical: row.indicatorCritical,
    stage: row.stage,
    weight: roundWeight(Number(row.weight)),
  };
}

function orderWeights(weights: WeightRow[]): WeightRow[] {
  return [...weights].sort(
    (left, right) =>
      left.zoneSortOrder - right.zoneSortOrder ||
      left.indicatorSortOrder - right.indicatorSortOrder ||
      left.indicatorName.localeCompare(right.indicatorName),
  );
}

function sumWeight(weights: WeightRow[]): number {
  return roundWeight(
    weights.reduce((total, item) => total + Number(item.weight), 0),
  );
}

function mapVersionSummary(version: VersionRow) {
  return {
    id: version.id,
    versionNumber: version.versionNumber,
    status: version.status,
    notes: version.notes,
    createdAt: version.createdAt,
    activatedAt: version.activatedAt,
    itemCount: version.weights.length,
    totalWeight: sumWeight(version.weights),
  };
}

function mapVersionDetail(version: VersionRow) {
  const ordered = orderWeights(version.weights);
  return {
    ...mapVersionSummary({ ...version, weights: ordered }),
    items: ordered.map(mapWeight),
  };
}

interface ActiveIndicatorRow {
  zone: Pick<ZoneRow, 'id' | 'name' | 'description' | 'sortOrder'>;
  indicator: Pick<
    IndicatorRow,
    'id' | 'name' | 'description' | 'sortOrder' | 'isCritical'
  >;
}

@Injectable()
export class MasterAuditService {
  constructor(private readonly prisma: PrismaService) {}

  async getAdminOverview() {
    const [zones, versions] = await Promise.all([
      this.prisma.zone.findMany({
        include: ZONE_INCLUDE,
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      }),
      this.prisma.checklistTemplateVersion.findMany({
        include: VERSION_INCLUDE,
        orderBy: { versionNumber: 'desc' },
      }),
    ]);

    const activeVersion =
      versions.find((version) => version.status === 'active') ?? null;
    const draftVersion =
      versions.find((version) => version.status === 'draft') ?? null;

    return {
      zones: zones.map(mapZone),
      versions: versions.map(mapVersionSummary),
      activeVersion: activeVersion ? mapVersionDetail(activeVersion) : null,
      draftVersion: draftVersion ? mapVersionDetail(draftVersion) : null,
    };
  }

  async getActiveTemplateForAuditor() {
    const active = await this.prisma.checklistTemplateVersion.findFirst({
      where: { status: 'active' },
      include: VERSION_INCLUDE,
      orderBy: { versionNumber: 'desc' },
    });
    return active ? mapVersionDetail(active) : null;
  }

  async createZone(input: CreateZoneInput, actorId: string) {
    await this.ensureZoneNameAvailable(input.name);
    return this.prisma.$transaction(async (tx) => {
      const zone = await tx.zone.create({
        data: {
          name: input.name,
          description: normalizeOptionalText(input.description),
          sortOrder: input.sortOrder ?? 0,
          isActive: input.isActive ?? true,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId,
          action: 'zone.created',
          entityType: 'zone',
          entityId: zone.id,
          metadata: {
            name: zone.name,
            sortOrder: zone.sortOrder,
            isActive: zone.isActive,
          },
        },
      });
      return { ...zone, indicators: [] };
    });
  }

  async updateZone(id: string, input: UpdateZoneInput, actorId: string) {
    const existing = await this.prisma.zone.findUnique({ where: { id } });
    if (!existing) {
      throw this.zoneNotFound();
    }
    if (Object.keys(input).length === 0) {
      throw this.emptyUpdate();
    }

    const data: {
      name?: string;
      description?: string | null;
      sortOrder?: number;
      isActive?: boolean;
    } = {};
    const changedFields: string[] = [];

    if (input.name !== undefined && input.name !== existing.name) {
      await this.ensureZoneNameAvailable(input.name, id);
      data.name = input.name;
      changedFields.push('name');
    }
    if (input.description !== undefined) {
      const description = normalizeOptionalText(input.description);
      if (description !== existing.description) {
        data.description = description;
        changedFields.push('description');
      }
    }
    if (input.sortOrder !== undefined && input.sortOrder !== existing.sortOrder) {
      data.sortOrder = input.sortOrder;
      changedFields.push('sortOrder');
    }
    if (input.isActive !== undefined && input.isActive !== existing.isActive) {
      data.isActive = input.isActive;
      changedFields.push('isActive');
    }

    if (changedFields.length === 0) {
      return existing;
    }

    return this.prisma.$transaction(async (tx) => {
      const zone = await tx.zone.update({ where: { id }, data });
      await tx.auditLog.create({
        data: {
          actorId,
          action: 'zone.updated',
          entityType: 'zone',
          entityId: zone.id,
          metadata: { fields: changedFields },
        },
      });
      return zone;
    });
  }

  async createIndicator(
    zoneId: string,
    input: CreateIndicatorInput,
    actorId: string,
  ) {
    const zone = await this.prisma.zone.findUnique({
      where: { id: zoneId },
      select: { id: true },
    });
    if (!zone) {
      throw this.zoneNotFound();
    }
    await this.ensureIndicatorNameAvailable(zoneId, input.name);

    return this.prisma.$transaction(async (tx) => {
      const indicator = await tx.indicator.create({
        data: {
          zoneId,
          name: input.name,
          description: normalizeOptionalText(input.description),
          sortOrder: input.sortOrder ?? 0,
          isActive: input.isActive ?? true,
          isCritical: input.isCritical ?? false,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId,
          action: 'indicator.created',
          entityType: 'indicator',
          entityId: indicator.id,
          metadata: {
            zoneId,
            name: indicator.name,
            sortOrder: indicator.sortOrder,
            isActive: indicator.isActive,
            isCritical: indicator.isCritical,
          },
        },
      });
      return indicator;
    });
  }

  async updateIndicator(
    id: string,
    input: UpdateIndicatorInput,
    actorId: string,
  ) {
    const existing = await this.prisma.indicator.findUnique({ where: { id } });
    if (!existing) {
      throw this.indicatorNotFound();
    }
    if (Object.keys(input).length === 0) {
      throw this.emptyUpdate();
    }

    const data: {
      name?: string;
      description?: string | null;
      sortOrder?: number;
      isActive?: boolean;
      isCritical?: boolean;
    } = {};
    const changedFields: string[] = [];

    if (input.name !== undefined && input.name !== existing.name) {
      await this.ensureIndicatorNameAvailable(
        existing.zoneId,
        input.name,
        id,
      );
      data.name = input.name;
      changedFields.push('name');
    }
    if (input.description !== undefined) {
      const description = normalizeOptionalText(input.description);
      if (description !== existing.description) {
        data.description = description;
        changedFields.push('description');
      }
    }
    if (input.sortOrder !== undefined && input.sortOrder !== existing.sortOrder) {
      data.sortOrder = input.sortOrder;
      changedFields.push('sortOrder');
    }
    if (input.isActive !== undefined && input.isActive !== existing.isActive) {
      data.isActive = input.isActive;
      changedFields.push('isActive');
    }
    if (
      input.isCritical !== undefined &&
      input.isCritical !== existing.isCritical
    ) {
      data.isCritical = input.isCritical;
      changedFields.push('isCritical');
    }

    if (changedFields.length === 0) {
      return existing;
    }

    return this.prisma.$transaction(async (tx) => {
      const indicator = await tx.indicator.update({ where: { id }, data });
      await tx.auditLog.create({
        data: {
          actorId,
          action: 'indicator.updated',
          entityType: 'indicator',
          entityId: indicator.id,
          metadata: { zoneId: indicator.zoneId, fields: changedFields },
        },
      });
      return indicator;
    });
  }

  async saveDraft(input: SaveChecklistDraftInput, actorId: string) {
    const prepared = await this.prepareDraftSnapshot(input);
    const notes = normalizeOptionalText(input.notes);

    try {
      return await this.prisma.$transaction(async (tx) => {
        const existingDraft = await tx.checklistTemplateVersion.findFirst({
          where: { status: 'draft' },
        });

        let versionId: string;
        let versionNumber: number;

        if (existingDraft) {
          versionId = existingDraft.id;
          versionNumber = existingDraft.versionNumber;
          await tx.checklistTemplateVersion.update({
            where: { id: versionId },
            data: { notes },
          });
          await tx.weight.deleteMany({ where: { templateVersionId: versionId } });
        } else {
          const latest = await tx.checklistTemplateVersion.aggregate({
            _max: { versionNumber: true },
          });
          versionNumber = (latest._max.versionNumber ?? 0) + 1;
          const created = await tx.checklistTemplateVersion.create({
            data: {
              versionNumber,
              status: 'draft',
              createdBy: actorId,
              notes,
            },
          });
          versionId = created.id;
        }

        await tx.weight.createMany({
          data: prepared.rows.map((row) => ({
            templateVersionId: versionId,
            ...row,
          })),
        });

        await tx.auditLog.create({
          data: {
            actorId,
            action: 'checklist_draft.saved',
            entityType: 'checklist_template_version',
            entityId: versionId,
            metadata: {
              versionNumber,
              itemCount: prepared.rows.length,
              totalWeight: prepared.totalWeight,
            },
          },
        });

        const saved = await tx.checklistTemplateVersion.findUniqueOrThrow({
          where: { id: versionId },
          include: VERSION_INCLUDE,
        });
        return mapVersionDetail(saved);
      });
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException({
          code: 'CHECKLIST_VERSION_CONFLICT',
          message:
            'Draft template sedang disimpan oleh proses lain. Muat ulang halaman lalu coba lagi.',
        });
      }
      throw error;
    }
  }

  async publishDraft(actorId: string) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const draft = await tx.checklistTemplateVersion.findFirst({
          where: { status: 'draft' },
          include: VERSION_INCLUDE,
        });
        if (!draft) {
          throw new BadRequestException({
            code: 'CHECKLIST_DRAFT_NOT_FOUND',
            message: 'Belum ada draft template untuk diterbitkan.',
            fieldErrors: {
              form: ['Simpan draft template terlebih dahulu sebelum menerbitkan.'],
            },
          });
        }

        const activeIndicators = await this.loadActiveIndicators(tx);
        if (activeIndicators.length === 0) {
          throw new BadRequestException({
            code: 'NO_ACTIVE_INDICATORS',
            message:
              'Tambahkan zona dan indikator aktif sebelum menerbitkan template.',
            fieldErrors: {
              items: ['Master audit belum memiliki indikator aktif.'],
            },
          });
        }

        const activeById = new Map(
          activeIndicators.map((item) => [item.indicator.id, item]),
        );
        const weightById = new Map<string, number>();
        const stageById = new Map<string, number>();
        for (const row of draft.weights) {
          weightById.set(row.indicatorId, Number(row.weight));
          stageById.set(row.indicatorId, row.stage);
        }

        if (
          weightById.size !== activeById.size ||
          Array.from(activeById.keys()).some((id) => !weightById.has(id))
        ) {
          throw new ConflictException({
            code: 'CHECKLIST_DRAFT_STALE',
            message:
              'Master berubah setelah draft disimpan. Simpan draft ulang sebelum menerbitkan versi.',
            fieldErrors: {
              items: [
                'Ada indikator aktif yang belum tercatat di draft atau sebaliknya.',
              ],
            },
          });
        }

        for (const weight of weightById.values()) {
          if (!Number.isFinite(weight) || weight < 0) {
            throw new BadRequestException({
              code: 'INVALID_WEIGHT',
              message: 'Bobot template tidak valid.',
              fieldErrors: {
                items: ['Bobot harus angka valid dan tidak negatif.'],
              },
            });
          }
        }
        const totalWeight = roundWeight(
          Array.from(weightById.values()).reduce((total, weight) => total + weight, 0),
        );
        if (totalWeight <= 0) {
          throw new BadRequestException({
            code: 'INVALID_WEIGHT_TOTAL',
            message: 'Total bobot template harus lebih dari 0.',
            fieldErrors: {
              items: ['Total bobot template harus lebih dari 0.'],
            },
          });
        }

        const previousActive = await tx.checklistTemplateVersion.findFirst({
          where: { status: 'active' },
          select: { id: true, versionNumber: true },
        });

        if (previousActive) {
          await tx.checklistTemplateVersion.update({
            where: { id: previousActive.id },
            data: { status: 'archived' },
          });
        }

        await tx.weight.deleteMany({
          where: { templateVersionId: draft.id },
        });
        await tx.weight.createMany({
          data: activeIndicators.map(({ zone, indicator }) => ({
            templateVersionId: draft.id,
            indicatorId: indicator.id,
            zoneName: zone.name,
            zoneDescription: zone.description,
            zoneSortOrder: zone.sortOrder,
            indicatorName: indicator.name,
            indicatorDescription: indicator.description,
            indicatorSortOrder: indicator.sortOrder,
            indicatorCritical: indicator.isCritical,
            stage: stageById.get(indicator.id) ?? 1,
            weight: weightById.get(indicator.id) ?? 0,
          })),
        });

        const activatedAt = new Date();
        const published = await tx.checklistTemplateVersion.update({
          where: { id: draft.id },
          data: { status: 'active', activatedAt },
          include: VERSION_INCLUDE,
        });

        await tx.auditLog.create({
          data: {
            actorId,
            action: 'checklist_version.published',
            entityType: 'checklist_template_version',
            entityId: published.id,
            metadata: {
              versionNumber: published.versionNumber,
              previousVersionNumber: previousActive?.versionNumber ?? null,
              itemCount: published.weights.length,
              totalWeight,
              activatedAt: activatedAt.toISOString(),
            },
          },
        });

        return mapVersionDetail(published);
      });
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof ConflictException
      ) {
        throw error;
      }
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException({
          code: 'CHECKLIST_VERSION_CONFLICT',
          message:
            'Versi template sedang diterbitkan oleh proses lain. Muat ulang halaman lalu coba lagi.',
        });
      }
      throw error;
    }
  }

  private async prepareDraftSnapshot(input: SaveChecklistDraftInput) {
    const activeIndicators = await this.loadActiveIndicators(this.prisma);
    if (activeIndicators.length === 0) {
      throw new BadRequestException({
        code: 'NO_ACTIVE_INDICATORS',
        message:
          'Tambahkan zona dan indikator aktif sebelum menyimpan draft template.',
        fieldErrors: {
          items: ['Master audit belum memiliki indikator aktif.'],
        },
      });
    }

    const weightById = new Map<string, number>();
    const stageById = new Map<string, number>();
    for (const item of input.items) {
      if (weightById.has(item.indicatorId)) {
        throw new BadRequestException({
          code: 'DUPLICATE_INDICATOR_WEIGHT',
          message: 'Setiap indikator hanya boleh muncul satu kali.',
          fieldErrors: {
            items: ['Daftar bobot memuat indikator yang sama lebih dari sekali.'],
          },
        });
      }
      weightById.set(item.indicatorId, item.weight);
      stageById.set(item.indicatorId, item.stage ?? 1);
    }

    const activeIds = new Set(
      activeIndicators.map((item) => item.indicator.id),
    );
    for (const id of weightById.keys()) {
      if (!activeIds.has(id)) {
        throw new BadRequestException({
          code: 'UNKNOWN_OR_INACTIVE_INDICATOR',
          message: 'Daftar bobot memuat indikator yang tidak aktif.',
          fieldErrors: {
            items: [
              'Daftar bobot memuat indikator yang tidak ada atau sudah nonaktif.',
            ],
          },
        });
      }
    }
    for (const item of activeIndicators) {
      if (!weightById.has(item.indicator.id)) {
        throw new BadRequestException({
          code: 'MISSING_INDICATOR_WEIGHT',
          message: 'Semua indikator aktif wajib memiliki bobot.',
          fieldErrors: {
            items: ['Semua indikator aktif wajib memiliki bobot.'],
          },
        });
      }
    }

    for (const weight of weightById.values()) {
      if (!Number.isFinite(weight) || weight < 0) {
        throw new BadRequestException({
          code: 'INVALID_WEIGHT',
          message: 'Bobot template tidak valid.',
          fieldErrors: {
            items: ['Bobot harus angka valid dan tidak negatif.'],
          },
        });
      }
    }

    const totalWeight = roundWeight(
      Array.from(weightById.values()).reduce((total, weight) => total + weight, 0),
    );
    if (totalWeight <= 0) {
      throw new BadRequestException({
        code: 'INVALID_WEIGHT_TOTAL',
        message: 'Total bobot template harus lebih dari 0.',
        fieldErrors: {
          items: ['Total bobot template harus lebih dari 0.'],
        },
      });
    }

    return {
      rows: activeIndicators.map(({ zone, indicator }) => ({
        indicatorId: indicator.id,
        zoneName: zone.name,
        zoneDescription: zone.description,
        zoneSortOrder: zone.sortOrder,
        indicatorName: indicator.name,
        indicatorDescription: indicator.description,
        indicatorSortOrder: indicator.sortOrder,
        indicatorCritical: indicator.isCritical,
        stage: stageById.get(indicator.id) ?? 1,
        weight: weightById.get(indicator.id) ?? 0,
      })),
      totalWeight,
    };
  }

  private async loadActiveIndicators(
    client: PrismaService | Parameters<Parameters<PrismaService['$transaction']>[0]>[0],
  ): Promise<ActiveIndicatorRow[]> {
    const zones = await client.zone.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        description: true,
        sortOrder: true,
        indicators: {
          where: { isActive: true },
          select: {
            id: true,
            name: true,
            description: true,
            sortOrder: true,
            isCritical: true,
          },
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        },
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });

    return zones.flatMap((zone) =>
      zone.indicators.map((indicator) => ({
        zone: {
          id: zone.id,
          name: zone.name,
          description: zone.description,
          sortOrder: zone.sortOrder,
        },
        indicator,
      })),
    );
  }

  private async ensureZoneNameAvailable(
    name: string,
    excludeId?: string,
  ): Promise<void> {
    const existing = await this.prisma.zone.findFirst({
      where: {
        name: { equals: name, mode: 'insensitive' },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException({
        code: 'ZONE_NAME_TAKEN',
        message: 'Nama zona sudah dipakai.',
        fieldErrors: { name: ['Nama zona sudah digunakan zona lain.'] },
      });
    }
  }

  private async ensureIndicatorNameAvailable(
    zoneId: string,
    name: string,
    excludeId?: string,
  ): Promise<void> {
    const existing = await this.prisma.indicator.findFirst({
      where: {
        zoneId,
        name: { equals: name, mode: 'insensitive' },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException({
        code: 'INDICATOR_NAME_TAKEN',
        message: 'Nama indikator sudah dipakai di zona ini.',
        fieldErrors: {
          name: ['Nama indikator sudah digunakan di zona yang sama.'],
        },
      });
    }
  }

  private zoneNotFound(): NotFoundException {
    return new NotFoundException({
      code: 'ZONE_NOT_FOUND',
      message: 'Zona tidak ditemukan.',
    });
  }

  private indicatorNotFound(): NotFoundException {
    return new NotFoundException({
      code: 'INDICATOR_NOT_FOUND',
      message: 'Indikator tidak ditemukan.',
    });
  }

  private emptyUpdate(): BadRequestException {
    return new BadRequestException({
      code: 'VALIDATION_ERROR',
      message: 'Tidak ada perubahan yang dikirim.',
      fieldErrors: { form: ['Kirim minimal satu field untuk diubah.'] },
    });
  }

  private isUniqueConstraintError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    );
  }
}
