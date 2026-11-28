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
    };
  }
}

const secret = getNextAuthSecret();

export const authOptions: NextAuthOptions = {
  secret,
  session: { strategy: "jwt" },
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
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      const u = user as unknown as { id?: string; role?: Role } | undefined;
      if (u?.id) {
        token.id = u.id;
        token.role = u.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as Role;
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
