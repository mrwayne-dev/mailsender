# Mailsender — How to Use

A friendly walkthrough for sending personalized, branded emails through your own
mailbox. No technical knowledge needed.

---

## What this app does

Mailsender lets you:

- **Design reusable email templates** with a simple block editor (logo, heading, text, button, etc.).
- **Personalize each email** with fields like `{{Name}}` and `{{Company}}` that fill in per recipient.
- **Send** through your own mailbox, so replies come back to you and a copy lands in your **Sent** folder.
- **Keep a record** of everything you've sent, with one-click resend.

---

## 1. Getting in

1. Open the app in your browser.
2. **First time?** Click **“Create one”** on the sign-in screen. Enter your email, a
   password (at least 8 characters), and the **invite code** you were given, then
   **Create account**. You'll be taken straight to your dashboard.
3. **Returning?** Just enter your email and password and click **Sign in**.

> 💡 Use the little **eye icon** in the password box to show/hide what you typed.

**Getting around:** on a computer you'll see a dark **sidebar** on the left with
Dashboard, Compose, Templates, Records, and Settings. On a phone, those live in a
**floating bar at the bottom of the screen**. Your **Log out** button is in the sidebar
(or the top bar on mobile).

---

## 2. Set up your account first (Settings)

Before sending, visit **Settings** once to get everything ready. Click **Save changes**
when you're done.

**Brand defaults** (used to pre-fill new templates):
- **Default sender name** — the name recipients see the email is from.
- **Reply-to address** — where replies go when someone hits “Reply”. Leave blank to use
  your sending address.
- **Primary color** — your brand color for buttons.
- **Brand logo** — click **Upload** to add your logo.
- **Footer text** — the fine print at the bottom of emails.
- **Daily send quota** — a safety cap on how many emails you can send per day.

**Mailbox connection:**
- **SMTP (sending)** — the mailbox details used to send. These are usually pre-filled.
- **IMAP (Sent copies)** — lets the app drop a copy of each email into your mailbox's
  **Sent** folder. Toggle **“Save sent emails to Sent folder”** on to enable it.

**Test it:** click **Send test** to email yourself a sample using your current settings.
If it arrives, you're ready to go. (Passwords are never shown back to you — leave the
password fields blank to keep the saved one.)

---

## 3. Dashboard — your overview

The Dashboard shows, at a glance:

- **Sent today / this week / this month** — how many emails you've sent.
- **Quota remaining** — how many more you can send today.
- **Recent sends** — your last 5 emails; click **View all** to open Records.

---

## 4. Templates — design your emails

Templates are reusable layouts you can send again and again. Open **Templates** to see
your saved ones. There's a ready-made **Starter Template** to use or edit.

### Create or edit a template
- Click **New template** (or **Edit** on an existing card).
- The screen has two sides: **controls on the left**, a **live preview on the right**
  that updates as you type.

**Email details**
- **Template name** — for your reference (recipients don't see it).
- **Subject line** — the email's subject. You can personalize it, e.g. `Welcome, {{Name}}`.
- **Preheader** — the short preview text inboxes show after the subject.

**Branding** — set the **primary color** (used for buttons) and **background** color.

**Content blocks** — your email is built from stackable blocks. Click **“Add a block”**
to choose one:

| Block | What it is |
|---|---|
| **Logo** | Your brand image at the top (upload or paste a URL) |
| **Eyebrow** | A small label above a heading |
| **Heading** | A title (choose Large or Medium) |
| **Body text** | A paragraph |
| **List** | A bulleted list (one item per line) |
| **Button** | A clickable call-to-action (set its label and link) |
| **Callout** | A highlighted note box |
| **Divider** | A horizontal line |
| **Spacer** | Blank vertical space |
| **Footer** | Fine print at the bottom |

For each block you can:
- **Reorder** it with the up/down arrows.
- **Delete** it with the trash icon.

**Personalization** — in the toolbar above the blocks you'll see tags like `{{Name}}`.
**Click into a text field first**, then click a tag to drop it in. When you send, those
tags get replaced with the real values you enter.

When you're happy, click **Save**. Back on the Templates list you can also:
- **Duplicate** a template to make a variation.
- **Delete** one (you'll be asked to confirm).

---

## 5. Compose — send an email

1. Open **Compose**.
2. **Template** — pick one from the dropdown.
3. **Recipient email** — type who it's going to.
4. **Personalization fields** — the app automatically shows a box for each variable in
   your template (e.g. *Name*, *Company*). Fill them in; the **preview updates live**.
5. Check the preview (toggle **Desktop / Mobile** to see both).
6. Click **Send email**.

You'll get a confirmation, and the email also lands in your mailbox's **Sent** folder.

---

## 6. Records — everything you've sent

Open **Records** to see a table of every email: date, recipient, template, and status
(**sent** or **failed**).

- **Search** by recipient using the box at the top right.
- **Click any row** to see the *exact* email that was delivered.
- From that view, click **Resend** to send it again to the same person.

On a phone, swipe the table sideways to see all the columns.

---

## Tips & troubleshooting

- **“Save sent emails” isn't copying to Sent?** Check the IMAP details in Settings and
  make sure the toggle is on, then use **Send test** to confirm.
- **My logo doesn't show in the email.** Logos must be reachable on the public internet.
  A logo uploaded on a local/test address won't load in a recipient's inbox — use the
  app on its live web address for real sends.
- **A send shows “failed” in Records.** Open the row to see the error message, fix the
  cause (often a mailbox/credential issue in Settings), and try again.
- **Hit your daily limit?** The quota resets the next day, or raise **Daily send quota**
  in Settings.
- **Forgot your password?** Ask your administrator to reset it.
- **Personalization shows `{{Name}}` literally in a sent email.** That means the field
  was left blank when sending — fill every personalization box in Compose.

---

*Need the technical details (architecture, API, setup)? See
[`PROJECT.md`](PROJECT.md).*
