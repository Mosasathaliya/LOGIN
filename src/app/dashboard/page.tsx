import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";

export default async function Dashboard() {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const handleLogout = async () => {
    "use server";
    const supabase = createClient();
    await supabase.auth.signOut();
    redirect("/");
  };

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-4xl rounded-lg border bg-card p-8 shadow-lg">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-primary">Dashboard</h1>
          <form action={handleLogout}>
            <Button variant="outline">Logout</Button>
          </form>
        </div>
        <div className="mb-8">
          <h2 className="text-2xl font-semibold">Welcome, {profile?.email || user.email}!</h2>
          <p className="text-muted-foreground">Here's your payment information.</p>
        </div>
        
        {/* Payment options will go here in the next step */}

      </div>
    </div>
  );
}
