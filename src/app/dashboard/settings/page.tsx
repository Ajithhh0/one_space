import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { ProfileForm } from "@/components/settings/profile-form";
import { ChangePasswordForm } from "@/components/settings/change-password-form";
import { CurrencyForm } from "@/components/settings/currency-form";
import { InstallAppCard } from "@/components/settings/install-app-card";
import { SignOutButton } from "@/components/layout/sign-out-button";

const providerLabels: Record<string, string> = {
  google: "Google",
  github: "GitHub",
};

export default async function SettingsPage() {
  const userId = await requireUserId();

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    include: { accounts: { select: { provider: true } } },
  });

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Settings</h2>
        <p className="text-muted-foreground">Manage your profile and account security.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile</CardTitle>
          <CardDescription>{user.email}</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm defaultName={user.name ?? ""} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Currency</CardTitle>
          <CardDescription>
            Default currency for new expenses. We try to detect this from your
            location the first time you visit, and fall back to USD if you
            don&apos;t grant location access.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CurrencyForm defaultCurrency={user.currency} />
        </CardContent>
      </Card>

      {user.password && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Password</CardTitle>
            <CardDescription>Update the password used to sign in.</CardDescription>
          </CardHeader>
          <CardContent>
            <ChangePasswordForm />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Install app</CardTitle>
          <CardDescription>
            Add One Space to your home screen for a faster, full-screen experience on your phone
            or tablet.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <InstallAppCard />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Connected accounts</CardTitle>
          <CardDescription>Third-party sign-in linked to this account.</CardDescription>
        </CardHeader>
        <CardContent>
          {user.accounts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No connected accounts.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {user.accounts.map((a) => (
                <Badge key={a.provider} variant="secondary">
                  {providerLabels[a.provider] ?? a.provider}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sign out</CardTitle>
          <CardDescription>End your session on this device.</CardDescription>
        </CardHeader>
        <CardContent>
          <SignOutButton />
        </CardContent>
      </Card>
    </div>
  );
}
