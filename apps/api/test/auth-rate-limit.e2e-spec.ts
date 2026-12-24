import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { randomUUID } from 'node:crypto';

describe('Rate limit auth (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it(
    'membatasi percobaan login berulang',
    async () => {
      const email = `rate-limit-${randomUUID()}@edutrax.test`;
      const statuses: number[] = [];

      for (let attempt = 0; attempt < 11; attempt += 1) {
        const response = await request(app.getHttpServer())
          .post('/auth/login')
          .send({ email, password: 'Rahasia123!' });
        statuses.push(response.status);
      }

      expect(statuses.slice(0, 10).every((status) => status === 401)).toBe(true);
      expect(statuses[10]).toBe(429);
    },
    15_000,
  );
});
