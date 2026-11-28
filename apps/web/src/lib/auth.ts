import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { getServerSession } from "next-auth";
import { db, users } from "@repo/db";
import { eq } from "drizzle-orm";
import { getNextAuthSecret } from "./auth-secret";
import { beginLoginAttempt, clientIp, DUMMY_PASSWORD_HASH, loginSucceeded } from "./login-throttle";

export type Role = "admin" | "reviewer" | "viewer";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      role: Role;
      mustRotatePassword: boolean;
    };
  }
}

const secret = getNextAuthSecret();

const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

export const authOptions: NextAuthOptions = {
  secret,
  session: { strategy: "jwt", maxAge: SESSION_MAX_AGE_SECONDS },
  jwt: { maxAge: SESSION_MAX_AGE_SECONDS },
  providers: [
    CredentialsProvider({
      name: "Email",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials.password) return null;
        const email = credentials.email.toLowerCase().trim();
        const ip = clientIp(req?.headers);
        if (!beginLoginAttempt(email, ip)) return null;
        const user = await db.query.users.findFirst({
          where: eq(users.email, email),
        });
        // Always hash, even for unknown emails, so timing does not reveal which accounts exist.
        const ok = await bcrypt.compare(credentials.password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
        if (!user || !ok) return null;
        loginSucceeded(email, ip);
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          mustRotatePassword: user.mustRotatePassword,
          passwordHash: user.passwordHash,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      const u = user as unknown as {
        id?: string;
        role?: Role;
        mustRotatePassword?: boolean;
        passwordHash?: string;
      } | undefined;
      if (u?.id) {
        token.id = u.id;
        token.role = u.role;
        token.mustRotatePassword = u.mustRotatePassword ?? false;
        token.passwordHash = u.passwordHash;
        return token;
      }
      // Re-read the user on every session read so role changes and deletions
      // take effect immediately. Throwing makes NextAuth drop the session.
      if (typeof token.id !== "string") throw new Error("SESSION_INVALID");
      const current = await db.query.users.findFirst({
        where: eq(users.id, token.id),
        columns: { id: true, email: true, name: true, role: true, mustRotatePassword: true, passwordHash: true },
      });
      if (!current) throw new Error("SESSION_REVOKED");
      // Rotating the password invalidates sessions minted against the old one.
      if (current.passwordHash !== token.passwordHash) throw new Error("SESSION_REVOKED");
      token.role = current.role;
      token.name = current.name;
      token.email = current.email;
      token.mustRotatePassword = current.mustRotatePassword;
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as Role;
        session.user.name = token.name as string;
        session.user.email = token.email as string;
        session.user.mustRotatePassword = (token.mustRotatePassword as boolean) ?? false;
      }
      return session;
    },
  },
  pages: { signIn: "/signin" },
};

export async function getSession() {
  return getServerSession(authOptions);
}

export async function requireUser() {
  const session = await getSession();
  if (!session?.user) throw new Error("UNAUTHENTICATED");
  return session.user;
}

export async function requireRole(...roles: Role[]) {
  const user = await requireUser();
  if (!roles.includes(user.role)) throw new Error("FORBIDDEN");
  return user;
}
