import AuthTabs from '@/components/auth/auth-tabs';

export default function Home() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4">
      <div className="text-center mb-8">
        <h1 className="text-5xl font-bold text-primary font-headline">
          LoginVerse
        </h1>
        <p className="text-muted-foreground mt-2 text-lg">
          Your secure gateway to the digital world.
        </p>
      </div>
      <AuthTabs />
    </main>
  );
}
