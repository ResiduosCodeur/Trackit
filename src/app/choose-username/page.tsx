import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { findSessionUser } from "@/lib/currentUser";
import { completeGoogleProfile } from "@/lib/googleProfile";
import { invitedGroupId } from "@/lib/groupInviteLink";
import { usernameHint } from "@/lib/username";
import UsernameForm from "./UsernameForm";

export default async function ChooseUsernamePage({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string | string[] }>;
}) {
  const { invite } = await searchParams;
  const destination = typeof invite === "string" && invitedGroupId(invite)
    ? `/join/${invite}`
    : "/dashboard";
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) redirect(destination === "/dashboard" ? "/" : destination);
  if (await findSessionUser(session)) redirect(destination);

  async function saveUsername(_previous: string, form: FormData) {
    "use server";
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) redirect("/");
    try {
      const error = await completeGoogleProfile(
        session.user.email, session.user.name, session.user.image, form.get("username"),
      );
      if (error === "UsernameRequired") return usernameHint;
      if (error === "UsernameTaken") return "That username is already taken.";
    } catch (error) {
      console.error(error);
      return "Could not save your username. Please try again.";
    }
    redirect(destination);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5">
      <section className="tk-card p-8">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Choose your username</h1>
        <p className="mt-2 text-sm text-muted">Your group members will see this name.</p>
        <UsernameForm save={saveUsername} />
      </section>
    </main>
  );
}
