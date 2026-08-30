import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
vi.mock('./prisma.js', () => ({ prisma: { user: { findUnique: vi.fn() }, ticket: { count: vi.fn() }, $disconnect: vi.fn() } }));
import request from 'supertest';
import app, { normalizeTicketInput } from './app.js';
import { prisma } from './prisma.js';
import bcrypt from 'bcryptjs';

describe('authentication and protected APIs', () => {
  it('rejects unauthenticated ticket requests', async () => { const response = await request(app).get('/api/tickets'); expect(response.status).toBe(401); expect(response.body.error.code).toBe('UNAUTHORIZED'); });
  it('returns a token for valid seeded-style credentials', async () => { vi.mocked(prisma.user.findUnique).mockResolvedValue({ id:'u1',username:'support',passwordHash:await bcrypt.hash('support123', 4),createdAt:new Date() } as any); const response=await request(app).post('/api/auth/login').send({username:'support',password:'support123'}); expect(response.status).toBe(200); expect(response.body.data.token).toBeTruthy(); });
  it('normalizes the UI status label before ticket validation', () => { expect(normalizeTicketInput({ status: 'In Progress' })).toEqual({ status: 'InProgress' }); });
});
