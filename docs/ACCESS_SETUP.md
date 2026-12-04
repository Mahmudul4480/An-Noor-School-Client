# Access setup

This is the one-time setup for staff logins, domains, and Firestore rules. Nothing here runs against production by itself. Do not put a password in this file, in git, or in chat.

The app does not deploy Firestore rules. Publish them yourself when you are ready:

```bash
firebase deploy --only firestore:rules
```

That publish adds the Managing Partner, Manager, and Director roles, read-only Director access, the append-only `activityLogs` collection, the Director `sessions` cap, teacher pending status, and Manager approval for tuition and admission fees that have no discount. It also blocks a teacher whose access is `disabled`, and it limits class results and guardian notices to the teacher's duty tags. Existing data is not migrated.

## 1. First Principal login

The screen **স্টাফ অ্যাকাউন্ট** can create the other mailboxes, but only after a Principal can sign in. Create that first account in the Firebase console. Do not invent a shared password.

1. Firebase console → Authentication → Users → Add user.
2. Email: `principle@annoorinternationalschool.com` (the mailbox spelling is `principle`).
3. Type a password only into the Firebase console, then immediately open that user and send a password-reset email. Sign in from the email and set a password only you know. Do not store the temporary console password.
4. Firebase console → Firestore → add these two documents by hand (the console bypasses security rules):

`users/{the new uid}`

- `role`: `principal`
- `email`: `principle@annoorinternationalschool.com`
- `status`: `active`
- `name`: the Principal's name

`staffAccess/principle@annoorinternationalschool.com`

- `role`: `principal`
- `email`: `principle@annoorinternationalschool.com`
- `status`: `active`
- `name`: the Principal's name

5. Sign in on the admin host. Open **স্টাফ অ্যাকাউন্ট** and create the other four mailboxes. Each click creates the Auth user with a random password that the screen never shows, writes the role, and sends a Firebase password-reset email to that mailbox.

| Email | Role |
| --- | --- |
| `principle@annoorinternationalschool.com` | Principal |
| `managingpartner@annoorinternationalschool.com` | Managing Partner (same powers as Principal) |
| `manager@annoorinternationalschool.com` | Manager |
| `accounts@annoorinternationalschool.com` | Accounts |
| `director@annoorinternationalschool.com` | Director (view only, 4 simultaneous logins) |

`info@annoorinternationalschool.com` is the public contact address. It is not an ERP login. Do not create an Auth user for it.

Teacher logins are different. The Manager enters the teacher's name, mobile (`01XXXXXXXXX`), class, section, and a first password. The account stays pending until the Principal or Managing Partner approves it. The teacher signs in with the mobile number. The synthetic address `01XXXXXXXXX@teacher.annoorinternationalschool.com` is never shown.

The Principal, Managing Partner, or Manager can turn a teacher's access off and back on. A disabled teacher is refused at login and by the Firestore rules, with the message `আপনার অ্যাক্সেস বন্ধ করা হয়েছে`. Each of those changes is appended to `activityLogs`.

Duty tags (ক্লাস টিচার, কোঅর্ডিনেটর, বিষয় শিক্ষক, পরীক্ষা কমিটি, and any extra tag named under অন্যান্য ট্যাগ) are assigned by the Principal or Managing Partner immediately. The Manager's assignment waits for that approval. A class teacher can take attendance, see their students, enter results, and send guardian notices for that class or section. A coordinator can see the attendance summary, unfinished results, and teacher list for the classes they coordinate. The rules only widen a teacher past their own class when a tag says so.

## 2. Vercel (same project)

Add these domains to the existing Vercel project. Do not create a second project.

- `annoorinternationalschool.com`
- `www.annoorinternationalschool.com`
- `admin.annoorinternationalschool.com`

Optional environment variables on that project:

- `VITE_PUBLIC_HOST` = `annoorinternationalschool.com`
- `VITE_ADMIN_HOST` = `admin.annoorinternationalschool.com`
- `NEXT_PUBLIC_WEBMAIL_URL` = `https://app.titan.email/` (only if the Titan address should differ)

If those are unset, the app uses the same two hostnames. `localhost` and `*.vercel.app` keep every route so previews still work.

`admin.annoorinternationalschool.com` and `www.admin` stay on the staff login (`/` and `/login`): staff email, and teacher mobile. The apex and `www` stay the guardian portal. A public page such as `/about` opened on the admin host goes to the main site. The host match ignores letter case, a port, a trailing dot, and `https://` if it is pasted into the env value.

## 3. Hostinger DNS

Add the records Vercel shows for this project. The usual set is:

| Host | Type | Value |
| --- | --- | --- |
| `@` | A | `76.76.21.21` |
| `www` | CNAME | `cname.vercel-dns.com` |
| `admin` | CNAME | `cname.vercel-dns.com` |

Use the exact values from the Vercel domain page if they differ. Do not change mail `MX` records. The mailboxes already exist.

## 4. Firebase Auth authorized domains

Authentication → Settings → Authorized domains. Add:

- `annoorinternationalschool.com`
- `www.annoorinternationalschool.com`
- `admin.annoorinternationalschool.com`
- `localhost` (usually already there)

Preview URLs on `*.vercel.app` must be added one by one if a preview build should sign in. The production domains above are the ones that matter.

## 5. What is not automatic

- No production Firestore read, write, or delete is part of this change.
- No migration script runs on deploy.
- Old pending admissions that were stored for the Principal stay with the Principal. New admissions with no discount go to the Manager. A discount or a reduced tuition fee sends the whole admission to the Principal or Managing Partner.
- New inventory and asset changes wait for the Principal or Managing Partner. Counter sales stay immediate unless the sale price is below the item's set price.
