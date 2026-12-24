import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class BookmarksService {
  constructor(private readonly prisma: PrismaService) {}

  async listForUser(userId: string) {
    const bookmarks = await this.prisma.bookmark.findMany({
      where: { userId },
      select: {
        createdAt: true,
        institution: {
          select: {
            id: true,
            name: true,
            slug: true,
            address: true,
            city: true,
            isActive: true,
            scoreSnapshots: {
              select: { totalScore: true, publishedAt: true },
              orderBy: { publishedAt: 'desc' },
              take: 1,
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return bookmarks.map((bookmark) => {
      const latest = bookmark.institution.scoreSnapshots[0] ?? null;
      return {
        institutionId: bookmark.institution.id,
        createdAt: bookmark.createdAt,
        isAvailable: bookmark.institution.isActive,
        institution: {
          id: bookmark.institution.id,
          name: bookmark.institution.name,
          slug: bookmark.institution.slug,
          address: bookmark.institution.address,
          city: bookmark.institution.city,
          latestScore: latest ? Number(latest.totalScore) : null,
          publishedAt: latest?.publishedAt ?? null,
        },
      };
    });
  }

  async toggleBookmark(userId: string, institutionId: string) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const institution = await tx.institution.findUnique({
          where: { id: institutionId },
          select: { id: true },
        });
        if (!institution) {
          throw new NotFoundException({
            code: 'INSTITUTION_NOT_FOUND',
            message: 'Institusi tidak ditemukan.',
          });
        }

        const existing = await tx.bookmark.findUnique({
          where: {
            userId_institutionId: { userId, institutionId },
          },
          select: { userId: true },
        });

        if (existing) {
          await tx.bookmark.delete({
            where: { userId_institutionId: { userId, institutionId } },
          });
          return { bookmarked: false };
        }

        await tx.bookmark.create({ data: { userId, institutionId } });
        return { bookmarked: true };
      });
    } catch (error) {
      if (this.isPrismaError(error, 'P2002')) {
        return { bookmarked: true };
      }
      if (this.isPrismaError(error, 'P2025')) {
        return { bookmarked: false };
      }
      throw error;
    }
  }

  private isPrismaError(error: unknown, code: string): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === code
    );
  }
}
