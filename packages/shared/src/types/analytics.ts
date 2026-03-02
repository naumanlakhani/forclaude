import { z } from "zod";
import { AuditAction } from "./enums.js";

export const AuditLog = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  action: AuditAction,
  details: z.record(z.unknown()).nullable(),
  ipAddress: z.string().nullable(),
  createdAt: z.date(),
});
export type AuditLog = z.infer<typeof AuditLog>;

export const AnalyticsEvent = z.object({
  event: z.string(),
  userId: z.string().uuid().nullable(),
  properties: z.record(z.unknown()).default({}),
  timestamp: z.date(),
});
export type AnalyticsEvent = z.infer<typeof AnalyticsEvent>;
