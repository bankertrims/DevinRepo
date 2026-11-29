"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
    setLoading(false);
    if (res?.error) {
      setError("Invalid email or password.");
    } else {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <div className="signin-grid flex items-center justify-center">
      <Card className="w-full max-w-sm border-t-2 border-t-primary">
        <CardHeader>
          <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-md bg-primary/10 text-primary">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <span className="instrument-label">Operations workspace</span>
          <CardTitle className="text-3xl tracking-tight">Ops Console</CardTitle>
          <CardDescription>Sign in with your demo account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-3">
            <label className="sr-only" htmlFor="email">Email</label>
            <Input
              id="email"
              type="email"
              placeholder="admin@demo.dev"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <label className="sr-only" htmlFor="password">Password</label>
            <Input
              id="password"
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </form>
          {process.env.NODE_ENV !== "production" && (
            <div className="mt-5 rounded-lg border bg-muted/60 p-3 text-xs text-muted-foreground">
              <p className="mb-1 font-medium text-foreground">Demo accounts</p>
              <p>admin@demo.dev / admin123 — admin</p>
              <p>reviewer@demo.dev / reviewer123 — reviewer</p>
              <p>viewer@demo.dev / viewer123 — viewer</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
