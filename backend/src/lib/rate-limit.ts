import rateLimit from "express-rate-limit";

const windowMs = 15 * 60 * 1000;

export const authLimiter = rateLimit({
  windowMs,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts. Try again later." },
});

export const publicFormLimiter = rateLimit({
  windowMs,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Try again later." },
});

export const trackLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests." },
});

export const apiLimiter = rateLimit({
  windowMs,
  limit: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests." },
});
