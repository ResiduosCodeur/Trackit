# TrackIt

TrackIt is a group expense tracker for splitting costs in Indian rupees (INR). Whether you're sharing rent with roommates or splitting a trip with friends, you can record who paid, choose how much each person owes, and keep track of repayments.

## Features

- **Group dashboard.** See recent groups, member counts, total spending, and your balance in each group. Browse all your groups or search by name.
- **Groups and invitations.** Create a group, invite people by username or email, or share a join link. Accept or decline invitations from the notification menu.
- **Group management.** Leaders can remove members, delete a group, and choose whether members can rename it or invite others. Members can leave a group, and leadership passes to another member when the leader leaves a group with members remaining.
- **Expense splitting.** Record a bill's description, amount, and payer. Split it equally among everyone, exclude people who didn't take part, or enter an exact amount for each person.
- **Group history.** Review expenses and repayments together, search expenses by name, and edit or delete entries when you have permission.
- **Balances.** See who owes whom after expenses and repayments are counted. When the group can settle up in fewer transfers, switch to the simplified view to see whom to pay.
- **Repayments and UPI.** Record full or partial payments you've sent or received. If the recipient has saved a UPI ID, scan a QR code with the amount filled in, then record the payment in TrackIt once it succeeds.
- **Accounts and profiles.** Sign up with email and password or sign in with Google. Update your name, username, or UPI ID, manage your password, recover it by email, or delete your account.
- **Mobile API.** Mobile clients can fetch dashboard and group data, join groups through invite links, and update a user's UPI ID.

## Tech stack

| Area | Technologies |
| --- | --- |
| Web app and API | Next.js 16 App Router, React 19, TypeScript 5 |
| Styling | Tailwind CSS 4, PostCSS |
| Database | MySQL with the `mysql2` driver |
| Authentication | NextAuth.js 4, Google sign-in, `bcryptjs` for password hashing, `jose` for token verification |
| Password recovery | Nodemailer over SMTP |
| UPI QR codes | `qrcode.react` |
| Linting | ESLint 9 with the Next.js configuration |
