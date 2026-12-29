import Link from "next/link";

import { bounceIfSignedIn } from "@/app/auth-actions";
import { LoginForm } from "@/components/AuthForms";
import { DevLogin } from "@/components/DevLogin";
import { authPath } from "@iinone/core/routes";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : "";
  const plan = typeof params.plan === "string" ? params.plan : "";
  await bounceIfSignedIn(next);

  return (
    <div>
      <h1 className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">Welcome back</h1>
      <p className="mt-2 text-sm text-muted">Enter your email and we will send you a sign-in code. No password needed.</p>
      <div className="mt-8">
        <LoginForm next={next} />
      </div>
      <p className="mt-8 text-center text-sm text-muted">
        No account?{" "}
        <Link className="font-semibold text-primary hover:underline" href={authPath("/signup", { next, plan })}>
          Create one
        </Link>
      </p>
      <DevLogin />
    </div>
  );
}
