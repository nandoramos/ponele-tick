import "server-only";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

export function isAuthConfigured(): boolean {
  return Boolean(process.env.AUTH_SECRET && process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
  pages: { signIn: "/", error: "/" },
  session: { strategy: "jwt" },
  callbacks: {
    jwt({ token, account }) {
      if (account) {
        if (account.provider !== "google" || !account.providerAccountId) return null;
        // Google's verified subject is stable even if the user's email changes.
        token.ownerId = `google:${account.providerAccountId}`;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && typeof token.ownerId === "string") {
        session.user.id = token.ownerId;
      }
      return session;
    },
  },
});
