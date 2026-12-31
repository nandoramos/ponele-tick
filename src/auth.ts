import "server-only";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { cookies } from "next/headers";
import { getDatabase } from "@/db/client";
import { pushRepository } from "@/db/push-repository";
import { deviceCookie } from "@/lib/push/subscription";
import { isCategoryId } from "@/lib/tasks/input";

export function isAuthConfigured(): boolean {
  return Boolean(process.env.AUTH_SECRET && process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
  pages: { signIn: "/", error: "/" },
  session: { strategy: "jwt" },
  events: {
    async signOut(message){
      if(!process.env.DATABASE_URL||!("token" in message)||typeof message.token?.ownerId!=="string")return;
      try{const device=(await cookies()).get(deviceCookie)?.value;if(isCategoryId(device))await pushRepository(getDatabase()).revoke(message.token.ownerId,device);}catch{}
    }
  },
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
