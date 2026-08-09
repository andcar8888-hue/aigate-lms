import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const VIDEO_SESSION_TTL = '10m';

export interface VideoSessionPayload {
  sub: string; // user id
  courseId: string;
}

export function signVideoSessionToken(payload: VideoSessionPayload): string {
  return jwt.sign(payload, env.jwtVideoSecret, { expiresIn: VIDEO_SESSION_TTL });
}

export function verifyVideoSessionToken(token: string): VideoSessionPayload {
  return jwt.verify(token, env.jwtVideoSecret) as VideoSessionPayload;
}
