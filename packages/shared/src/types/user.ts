import { z } from "zod";
import { MaximizeMode } from "./enums.js";

export const UserPreferences = z.object({
  maximizeMode: MaximizeMode.default("auto"),
  dataRetentionDays: z.number().int().min(30).max(730).default(90),
  reminderSchedule: z.array(z.number().int()).default([30, 14, 7, 2]), // days before deadline
});
export type UserPreferences = z.infer<typeof UserPreferences>;

export const User = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string().nullable(),
  preferences: UserPreferences,
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type User = z.infer<typeof User>;
