import { Nav } from "@/components/nav";
import { requireStudent } from "@/lib/data";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile, user } = await requireStudent();
  const name = profile.full_name || user.email || "Student";
  return (
    <div className="min-h-screen lg:pl-60">
      <Nav name={name} />
      <main className="mx-auto max-w-4xl px-4 py-6 lg:px-10 lg:py-10">{children}</main>
    </div>
  );
}
