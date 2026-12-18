/**
 * Lightweight in-memory fixed-window rate limiter factory.
 * Calls .unref() on its cleanup timer so it never blocks process shutdown or tests.
 */
const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 30,
  message = "Too many requests, please try again later.",
  keyGenerator,
} = {}) => {
  const hits = new Map();

  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (entry.resetAt <= now) {
        hits.delete(key);
      }
    }
  }, Math.max(windowMs, 60 * 1000));

  if (typeof cleanupInterval.unref === "function") {
    cleanupInterval.unref();
  }

  return (req, res, next) => {
    const now = Date.now();
    const key =
      typeof keyGenerator === "function"
        ? keyGenerator(req)
        : req.ip || req.socket?.remoteAddress || "unknown";

    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    entry.count += 1;

    const remaining = Math.max(0, max - entry.count);
    const resetSeconds = Math.ceil((entry.resetAt - now) / 1000);

    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader("X-RateLimit-Remaining", String(remaining));
    res.setHeader("X-RateLimit-Reset", String(resetSeconds));

    if (entry.count > max) {
      res.setHeader("Retry-After", String(Math.max(1, resetSeconds)));
      return res.status(429).json({
        success: false,
        message,
      });
    }

    return next();
  };
};

module.exports = {
  createRateLimiter,
};
