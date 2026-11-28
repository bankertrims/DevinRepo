import { withAuth } from "next-auth/middleware";
import { getNextAuthSecret } from "@/lib/auth-secret";

export default withAuth({
  secret: getNextAuthSecret(),
  pages: { signIn: "/signin" },
});

export const config = {
  matcher: ["/((?!signin|api/auth|_next/static|_next/image|favicon.ico).*)"],
};
