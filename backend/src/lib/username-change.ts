import type { UserRow } from "../db/types.js";

export const USERNAME_CHANGE_COOLDOWN_DAYS = 14;
const COOLDOWN_MS = USERNAME_CHANGE_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;

export function usernameChangeAvailableAt(user: Pick<UserRow, "username_changed_at">): Date | null {
  if (!user.username_changed_at) return null;
  return new Date(new Date(user.username_changed_at).getTime() + COOLDOWN_MS);
}

export function canChangeUsername(user: Pick<UserRow, "username_changed_at">): boolean {
  const availableAt = usernameChangeAvailableAt(user);
  return !availableAt || Date.now() >= availableAt.getTime();
}

export function daysUntilUsernameChange(user: Pick<UserRow, "username_changed_at">): number {
  const availableAt = usernameChangeAvailableAt(user);
  if (!availableAt) return 0;
  return Math.max(0, Math.ceil((availableAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000)));
}

export function usernameChangeBlockedMessage(user: Pick<UserRow, "username_changed_at">): string {
  const days = daysUntilUsernameChange(user);
  if (days <= 0) return "You cannot change your username yet";
  if (days === 1) return "You can change your username again in 1 day";
  return `You can change your username again in ${days} days`;
}
