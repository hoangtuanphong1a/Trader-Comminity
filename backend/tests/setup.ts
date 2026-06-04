// Test environment defaults — keep deterministic, no real network
process.env.NODE_ENV = process.env.NODE_ENV || "test";
process.env.JWT_ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET || "test-access-secret-min-32-chars-aaaaaaaaaaaaaa";
process.env.JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || "test-refresh-secret-min-32-chars-bbbbbbbbbbbb";
process.env.JWT_ACCESS_TTL = process.env.JWT_ACCESS_TTL || "15m";
process.env.JWT_REFRESH_TTL = process.env.JWT_REFRESH_TTL || "7d";
// Không hardcode thông tin DB thật — đặt DATABASE_URL qua biến môi trường khi chạy test.
process.env.DATABASE_URL =
  process.env.DATABASE_URL ||
  "mysql://root:password@localhost:3306/trader_community_test";
process.env.LOG_LEVEL = process.env.LOG_LEVEL || "error";
process.env.BCRYPT_ROUNDS = process.env.BCRYPT_ROUNDS || "10";
// Effectively disable rate limits in tests
process.env.LOGIN_RATE_LIMIT_MAX = process.env.LOGIN_RATE_LIMIT_MAX || "10000";
process.env.LOGIN_RATE_LIMIT_WINDOW_MS = process.env.LOGIN_RATE_LIMIT_WINDOW_MS || "1000";
process.env.SENSITIVE_RATE_LIMIT_MAX = process.env.SENSITIVE_RATE_LIMIT_MAX || "10000";
process.env.SENSITIVE_RATE_LIMIT_WINDOW_MS =
  process.env.SENSITIVE_RATE_LIMIT_WINDOW_MS || "1000";
