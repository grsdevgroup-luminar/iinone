import Link from "next/link";

import { bounceIfSignedIn } from "@/app/auth-actions";
import { SignupForm } from "@/components/AuthForms";
import { authPath } from "@iinone/core/routes";

export const metadata = { title: "Create a register" };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : "";
  const plan = typeof params.plan === "string" ? params.plan : "";
  await bounceIfSignedIn(next);

  return (
    <div>
      <h1 className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">Create your register</h1>
      <p className="mt-2 text-sm text-muted">Set up your certification body now. You can invite auditors and staff once you are in.</p>
      <div className="mt-8">
        <SignupForm planId={plan} next={next} />
      </div>
      <p className="mt-8 text-center text-sm text-muted">
        Have an account?{" "}
        <Link className="font-semibold text-primary hover:underline" href={authPath("/login", { next, plan })}>
          Sign in
        </Link>
      </p>
    </div>
  );
}
