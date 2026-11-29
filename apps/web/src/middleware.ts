import { withAuth } from "next-auth/middleware";
import { getNextAuthSecret } from "@/lib/auth-secret";

export default withAuth(
  function middleware(req) {
    // Users provisioned with an initial password must rotate it before
    // reaching any other page.
    if (
      req.nextauth.token?.mustRotatePassword &&
      !req.nextUrl.pathname.startsWith("/change-password")
    ) {
      const url = req.nextUrl.clone();
      url.pathname = "/change-password";
      return Response.redirect(url);
    }
  },
  {
    secret: getNextAuthSecret(),
    pages: { signIn: "/signin" },
  },
);

export const config = {
  matcher: ["/((?!signin|api/auth|_next/static|_next/image|favicon.ico).*)"],
};
