import dotenv from 'dotenv'

dotenv.config()

function required(name, fallback = undefined) {
  const value = process.env[name] ?? fallback
  if (value === undefined || value === '') {
    throw new Error(`Missing required env var: ${name}`)
  }
  return value
}

function csv(name, fallback = '') {
  return required(name, fallback)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

export const env = {
  nodeEnv: required('NODE_ENV', 'development'),
  port: Number(required('PORT', '5000')),
  mongoUri: required('MONGODB_URI'),
  corsOrigins: csv('CORS_ORIGINS', 'http://localhost:5173'),
  jwtAccessSecret: required('JWT_ACCESS_SECRET'),
  jwtAccessExpiresIn: required('JWT_ACCESS_EXPIRES_IN', '30d'),
  cookieName: required('COOKIE_NAME', 'yabasha_token'),
  cookieSecure: required('COOKIE_SECURE', 'false') === 'true',
  cookieSameSite: required('COOKIE_SAME_SITE', 'lax'),
}
