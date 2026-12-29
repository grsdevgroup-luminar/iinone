const Bar = ({ className }: { className: string }) => <div className={`skeleton ${className}`} />;

function FieldBars({ help = false }: { help?: boolean }) {
  return (
    <div className={help ? "py-0.5" : "pt-0.5"}>
      <Bar className="mb-2 h-3.5 w-24" />
      <Bar className="h-11" />
      {help && <Bar className="mt-2.5 h-3.5 w-64 max-w-full" />}
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div role="status">
      <span className="sr-only">Loading…</span>
      <div aria-hidden>
        <Bar className="h-9 w-56" />
        <Bar className="mt-2.5 h-4 w-full" />
        <Bar className="mt-1.5 h-4 w-2/3" />
        <div className="mt-8">{children}</div>
        <Bar className="mx-auto mt-8 h-4 w-44" />
      </div>
    </div>
  );
}

export function LoginSkeleton() {
  return (
    <Shell>
      <div className="space-y-5">
        <FieldBars />
        <Bar className="h-12" />
      </div>
    </Shell>
  );
}

export function SignupSkeleton() {
  return (
    <Shell>
      <div className="space-y-7">
        <div className="space-y-4">
          <Bar className="h-5 w-40" />
          <FieldBars />
          <FieldBars help />
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldBars />
            <FieldBars />
          </div>
        </div>
        <div className="space-y-4">
          <Bar className="h-5 w-28" />
          <FieldBars />
          <FieldBars />
        </div>
        <Bar className="h-12" />
      </div>
    </Shell>
  );
}
