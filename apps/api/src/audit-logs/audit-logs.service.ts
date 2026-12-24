import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { AuthContext } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuditLogQuery } from './audit-logs.schemas.js';

function parseDateBoundary(value: string, endOfDay: boolean): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(
      `${value}T${endOfDay ? '23:59:59.999' : '00:00:00'}+08:00`,
    );
  }
  return new Date(value);
}

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: AuditLogQuery, actor: AuthContext['user']) {
    if (actor.role !== 'admin' && actor.role !== 'auditor') {
      throw new ForbiddenException({
        code: 'FORBIDDEN_ROLE',
        message: 'Anda tidak memiliki akses ke audit log.',
      });
    }

    const scopeWhere = actor.role === 'auditor' ? { actorId: actor.id } : {};
    const createdAt: { gte?: Date; lte?: Date } = {};
    if (query.from) {
      createdAt.gte = parseDateBoundary(query.from, false);
    }
    if (query.to) {
      createdAt.lte = parseDateBoundary(query.to, true);
    }
    if (
      createdAt.gte &&
      createdAt.lte &&
      createdAt.gte.getTime() > createdAt.lte.getTime()
    ) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Periksa kembali data yang dikirim.',
        fieldErrors: {
          from: ['Tanggal awal tidak boleh setelah tanggal akhir.'],
        },
      });
    }

    const where = {
      ...scopeWhere,
      ...(query.action ? { action: query.action } : {}),
      ...(createdAt.gte || createdAt.lte ? { createdAt } : {}),
    };
    const skip = (query.page - 1) * query.pageSize;

    const [total, rows, actionRows] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip,
        take: query.pageSize,
        select: {
          id: true,
          action: true,
          entityType: true,
          entityId: true,
          createdAt: true,
          actor: {
            select: { id: true, fullName: true, role: true },
          },
        },
      }),
      this.prisma.auditLog.findMany({
        where: scopeWhere,
        distinct: ['action'],
        select: { action: true },
        orderBy: { action: 'asc' },
      }),
    ]);

    return {
      items: rows.map((row) => ({
        id: row.id,
        action: row.action,
        entityType: row.entityType,
        entityId: row.entityId,
        createdAt: row.createdAt,
        actor: row.actor
          ? {
              id: row.actor.id,
              fullName: row.actor.fullName,
              role: row.actor.role,
            }
          : null,
      })),
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
      actions: actionRows.map((row) => row.action),
    };
  }
}
