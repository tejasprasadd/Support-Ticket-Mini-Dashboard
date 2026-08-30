import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Prisma, TicketStatus } from '@prisma/client';
import { config } from './config.js';
import { prisma } from './prisma.js';
import { requireAuth } from './auth.js';
import type { AuthRequest } from './types.js';
import { ticketPatchSchema, ticketSchema } from './validation.js';

const app = express();
app.use(cors());
app.use(express.json());
const statusLabels: Record<string, string> = { Open: 'Open', InProgress: 'In Progress', Resolved: 'Resolved' };
const priorityRank: Record<string, number> = { Low: 1, Medium: 2, High: 3 };
const asDate = (value: string) => new Date(`${value}T00:00:00.000Z`);
const ticketOutput = (ticket: any) => ({ ...ticket, dueDate: ticket.dueDate.toISOString().slice(0, 10), status: statusLabels[ticket.status] ?? ticket.status });
const parseStatus = (value?: string) => value === 'In Progress' ? 'InProgress' : value;
export const normalizeTicketInput = (input: unknown) => {
  if (!input || typeof input !== 'object') return input;
  const payload = input as Record<string, unknown>;
  return { ...payload, ...(typeof payload.status === 'string' ? { status: parseStatus(payload.status) } : {}) };
};
const fields = (error: any) => Object.fromEntries(error.issues.map((i: any) => [i.path.join('.'), i.message]));

app.get('/health', (_req, res) => res.json({ data: { status: 'ok' } }));
app.post('/api/auth/login', async (req, res, next) => {
  try {
    const username = String(req.body?.username ?? '').trim();
    const password = String(req.body?.password ?? '');
    const user = await prisma.user.findUnique({ where: { username } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid username or password.' } });
    const token = jwt.sign({ id: user.id, username: user.username }, config.jwtSecret, { expiresIn: '8h' });
    res.json({ data: { token, user: { id: user.id, username: user.username } } });
  } catch (error) { next(error); }
});

app.use('/api', requireAuth);
app.get('/api/dashboard/summary', async (_req, res, next) => {
  try {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const [total, open, resolved, overdue] = await Promise.all([
      prisma.ticket.count(), prisma.ticket.count({ where: { status: 'Open' } }), prisma.ticket.count({ where: { status: 'Resolved' } }),
      prisma.ticket.count({ where: { status: { not: 'Resolved' }, dueDate: { lt: today } } }),
    ]);
    res.json({ data: { total, open, overdue, resolved } });
  } catch (error) { next(error); }
});

function ticketWhere(query: Request['query']): Prisma.TicketWhereInput {
  const status = parseStatus(query.status as string | undefined);
  const where: Prisma.TicketWhereInput = {
    ...(status ? { status: status as TicketStatus } : {}),
    ...(query.priority ? { priority: String(query.priority) as any } : {}),
    ...(query.category ? { category: String(query.category) as any } : {}),
  };
  const search = String(query.search ?? '').trim();
  if (search) where.OR = [{ customerName: { contains: search, mode: 'insensitive' } }, { customerEmail: { contains: search, mode: 'insensitive' } }];
  return where;
}
app.get('/api/tickets', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1); const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 10));
    const sortBy = ['createdAt', 'dueDate', 'priority', 'status'].includes(String(req.query.sortBy)) ? String(req.query.sortBy) : 'createdAt';
    const direction = req.query.direction === 'asc' ? 'asc' : 'desc'; const where = ticketWhere(req.query);
    const [total, tickets] = await Promise.all([prisma.ticket.count({ where }), prisma.ticket.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { [sortBy]: direction } })]);
    const sorted = sortBy === 'priority' ? tickets.sort((a, b) => direction === 'asc' ? priorityRank[a.priority] - priorityRank[b.priority] : priorityRank[b.priority] - priorityRank[a.priority]) : tickets;
    res.json({ data: sorted.map(ticketOutput), meta: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } });
  } catch (error) { next(error); }
});
app.get('/api/tickets/export.csv', async (req, res, next) => {
  try {
    const tickets = await prisma.ticket.findMany({ where: ticketWhere(req.query), orderBy: { createdAt: 'desc' } });
    const esc = (v: unknown) => `"${String(v ?? '').replaceAll('"', '""')}"`;
    const rows = [['Customer Name','Customer Email','Category','Priority','Status','Due Date','Created Time','Description'], ...tickets.map(t => [t.customerName,t.customerEmail,t.category,t.priority,statusLabels[t.status],t.dueDate.toISOString().slice(0,10),t.createdAt.toISOString(),t.description])];
    res.setHeader('Content-Type', 'text/csv'); res.setHeader('Content-Disposition', 'attachment; filename="tickets.csv"'); res.send(rows.map(row => row.map(esc).join(',')).join('\n'));
  } catch (error) { next(error); }
});
app.post('/api/tickets', async (req: AuthRequest, res, next) => {
  try { const result = ticketSchema.safeParse(normalizeTicketInput(req.body)); if (!result.success) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Check the ticket fields.', fields: fields(result.error) } }); const ticket = await prisma.ticket.create({ data: { ...result.data, dueDate: asDate(result.data.dueDate) } }); res.status(201).json({ data: ticketOutput(ticket) }); } catch (error) { next(error); }
});
app.get('/api/tickets/:id', async (req, res, next) => { try { const ticket = await prisma.ticket.findUnique({ where: { id: req.params.id } }); if (!ticket) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Ticket not found.' } }); res.json({ data: ticketOutput(ticket) }); } catch (error) { next(error); } });
app.patch('/api/tickets/:id', async (req: AuthRequest, res, next) => {
  try {
    const result = ticketPatchSchema.safeParse(normalizeTicketInput(req.body)); if (!result.success) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Check the ticket fields.', fields: fields(result.error) } });
    const current = await prisma.ticket.findUnique({ where: { id: String(req.params.id) } }); if (!current) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Ticket not found.' } });
    const data: any = { ...result.data }; if (data.dueDate) data.dueDate = asDate(data.dueDate); if (data.status) data.status = parseStatus(data.status);
    const ticket = await prisma.$transaction(async tx => { const updated = await tx.ticket.update({ where: { id: current.id }, data }); if (data.status && data.status !== current.status) await tx.ticketActivity.create({ data: { ticketId: current.id, actorId: req.user!.id, oldStatus: current.status, newStatus: data.status } }); return updated; });
    res.json({ data: ticketOutput(ticket) });
  } catch (error) { next(error); }
});
app.delete('/api/tickets/:id', async (req, res, next) => { try { await prisma.ticket.delete({ where: { id: req.params.id } }); res.status(204).send(); } catch (error: any) { if (error.code === 'P2025') return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Ticket not found.' } }); next(error); } });
app.get('/api/tickets/:id/activity', async (req, res, next) => { try { const entries = await prisma.ticketActivity.findMany({ where: { ticketId: req.params.id }, include: { actor: { select: { username: true } } }, orderBy: { createdAt: 'desc' } }); res.json({ data: entries.map(e => ({ ...e, oldStatus: statusLabels[e.oldStatus], newStatus: statusLabels[e.newStatus], actor: e.actor.username })) }); } catch (error) { next(error); } });
app.use((error: any, _req: Request, res: Response, _next: NextFunction) => { console.error(error); res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' } }); });
export default app;
