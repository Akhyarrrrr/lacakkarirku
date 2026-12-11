import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { db } from '@/lib/db'
import { authAccounts, authSessions, authUsers, authVerifications } from '@/lib/schema'
import { APIError } from 'better-auth/api'
import { sendEmail } from '@/lib/email'
import { isAllowedEmail } from '@/lib/allowlist'

const baseURL = process.env.BETTER_AUTH_URL || 'http://localhost:3000'

export const betterAuthInstance = betterAuth({
  appName: 'LacakKarirku',
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [baseURL],
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: { user: authUsers, session: authSessions, account: authAccounts, verification: authVerifications },
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => sendEmail({
      to: user.email,
      subject: 'Reset password LacakKarirku',
      html: `<p>Klik tautan berikut untuk mengatur ulang password:</p><p><a href="${url}">Reset password</a></p>`,
    }),
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => sendEmail({
      to: user.email,
      subject: 'Verifikasi email LacakKarirku',
      html: `<p>Selamat datang di LacakKarirku.</p><p><a href="${url}">Verifikasi email</a></p>`,
    }),
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (!isAllowedEmail(user.email)) {
            throw new APIError('FORBIDDEN', { message: 'Sign-up is closed. Try the demo instead.' })
          }
          return { data: user }
        },
      },
    },
  },
  // The auth tables use text ids with no database default, so ids are made here ("uuid" would leave them to Postgres).
  advanced: { database: { generateId: () => crypto.randomUUID() }, useSecureCookies: process.env.NODE_ENV === 'production' },
})
