import { Breadcrumb, PageHeader } from "@/components/ui";
import { CURRENCIES } from "@/lib/currencies";
import { CreateTenantForm } from "@/components/platform/AccountControls";

export const metadata = { title: "Create tenant" };

export default function NewTenantPage() {
  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ href: "/platform/tenants", label: "Tenants" }, { label: "Create tenant" }]} />
      <PageHeader
        title="Create a tenant"
        lead="Sets up the certification body with the standard stages and forms, and emails its founder an invite to sign in."
      />
      <CreateTenantForm currencies={CURRENCIES} />
    </div>
  );
}
