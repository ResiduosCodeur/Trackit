import Image from "next/image";
import Link from "next/link";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";

import { getCurrentUser } from "@/lib/currentUser";
import { type Invitation, NotificationBell, UserMenu } from "./HeaderMenus";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <Image alt="" height={32} priority src="/images/logo-rupee.png" style={{ height: 32, width: "auto" }} unoptimized width={27} />
      <span className="text-2xl font-semibold tracking-tight text-ink">TrackIt</span>
    </span>
  );
}

export default async function AppHeader() {
  const user = await getCurrentUser();
  const name = user?.username ?? "Account";
  const email = user?.email ?? "";
  const image = user?.image ?? null;
  const [invitations] = user ? await db.execute<(Invitation & RowDataPacket)[]>(
    `SELECT i.id, g.name AS groupName, u.username AS inviter
     FROM invitations i
     JOIN user_groups g ON g.id = i.group_id
     JOIN users u ON u.id = i.inviter_id
     WHERE i.recipient_id = ? AND i.status = 'pending' ORDER BY i.id DESC`,
    [user.id],
  ) : [[]];

  return (
    <header className="flex items-center justify-between gap-3 py-5 sm:py-6">
      <Link aria-label="TrackIt home" href="/dashboard">
        <Logo />
      </Link>

      <div className="flex items-center gap-1.5 sm:gap-3">
        <NotificationBell invitations={invitations} />
        <UserMenu name={name} email={email} image={image} />
      </div>
    </header>
  );
}
