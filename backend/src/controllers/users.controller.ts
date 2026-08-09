import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import {
  createUser,
  deleteUser,
  findUserByEmail,
  listUsers,
  updateUser,
} from '../services/user.repository.js';
import { toPublicUser } from '../types/user.js';

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1),
  role: z.enum(['admin', 'student']),
});

const updateUserSchema = z.object({
  email: z.string().email().optional(),
  password: z.string().min(8).optional(),
  name: z.string().min(1).optional(),
  role: z.enum(['admin', 'student']).optional(),
});

// Deliberately narrower than updateUserSchema — no role or email, so a student
// can't self-promote to admin or take over another account's email via profile edit.
const updateSelfSchema = z.object({
  name: z.string().min(1).optional(),
  password: z.string().min(8).optional(),
});

export async function list(_req: Request, res: Response) {
  const users = await listUsers();
  res.json({ users: users.map(toPublicUser) });
}

export async function create(req: Request, res: Response) {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const existing = await findUserByEmail(parsed.data.email);
  if (existing) {
    res.status(409).json({ error: 'A user with this email already exists' });
    return;
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = await createUser({
    email: parsed.data.email,
    passwordHash,
    role: parsed.data.role,
    name: parsed.data.name,
  });
  res.status(201).json({ user: toPublicUser(user) });
}

export async function update(req: Request, res: Response) {
  const parsed = updateUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const passwordHash = parsed.data.password
    ? await bcrypt.hash(parsed.data.password, 12)
    : undefined;

  const user = await updateUser(req.params.id as string, {
    email: parsed.data.email,
    passwordHash,
    role: parsed.data.role,
    name: parsed.data.name,
  });

  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ user: toPublicUser(user) });
}

export async function updateMe(req: Request, res: Response) {
  const parsed = updateSelfSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const passwordHash = parsed.data.password
    ? await bcrypt.hash(parsed.data.password, 12)
    : undefined;

  const user = await updateUser(req.user!.id, { passwordHash, name: parsed.data.name });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ user: toPublicUser(user) });
}

export async function remove(req: Request, res: Response) {
  if (req.params.id === req.user?.id) {
    res.status(400).json({ error: 'You cannot delete your own account' });
    return;
  }

  const deleted = await deleteUser(req.params.id as string);
  if (!deleted) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.status(204).send();
}
