# Keeping Google connected (stop reconnecting every week)

## Why it happens

Your Google Cloud project's OAuth consent screen is set to **External** and its
publishing status is **Testing**. In that state Google gives every connection a
refresh token that **expires after 7 days**. That applies to everyone, even
people listed as test users. When the token expires, sync stops until you
press Connect again.

The fix is to switch the publishing status to **In production**. You don't
need to change any code.

## Step by step

1. Open [Google Cloud Console](https://console.cloud.google.com) and select
   the project that holds Student Keep's OAuth client. That's the client whose ID is in
   `GOOGLE_CLIENT_ID` on Vercel.
2. Go to **Google Auth Platform → Audience**. On older consoles this is
   **APIs & Services → OAuth consent screen**.
3. Under **Publishing status** it says **Testing**. Click **Publish app**,
   then **Confirm**.
4. If Google asks you to complete the branding page first, fill it in:
   - App name: `Student Keep`
   - User support email and developer contact: your email
   - App home page: `https://<your-domain>`
   - Privacy policy: `https://<your-domain>/privacy`. The app already has
     this page.
   - Authorized domain: your production domain
   Save, go back to **Audience**, and publish.
5. Google may say the app needs **verification**. That's because Calendar
   and Tasks are "sensitive" scopes. **You can skip it** for personal use:
   - The app works unverified. When someone connects, Google shows a
     "Google hasn't verified this app" screen. Click **Advanced → Go to
     Student Keep (unsafe)** to continue.
   - An unverified app is limited to **100 users**.
   - Verify only if you want more users or want the warning gone. That
     needs proof you own the domain, the privacy policy, and a short video
     of the app. Google reviews it in days to weeks.
6. **Reconnect once.** The token you have now was issued while the app was
   in Testing, so it still expires on its 7-day date. In Student Keep, open
   **Settings → Google**, press **Disconnect**, then **Connect**, and accept
   the screens. The new token has no 7-day limit.
7. **Check it worked.** After more than 7 days, open Settings and press
   **Save**. It should sync without asking you to reconnect.

## When you'd still need to reconnect

Even in production, Google ends a connection when any of these happens:

- You remove Student Keep's access at
  [myaccount.google.com/permissions](https://myaccount.google.com/permissions),
  or press Disconnect in the app.
- The connection goes unused for 6 months.
- The same Google account connects more than 100 times to this OAuth client.
  The oldest connections are then dropped.
- `GOOGLE_TOKEN_ENCRYPTION_KEY` changes on Vercel. The stored tokens can't be
  read any more.
