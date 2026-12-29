# Firebase security settings to check (owner, in the Firebase console)

The app's Firebase rules are not kept in this repo, so nobody can check them from the code.
The web settings in `.env` (API key, project id) are public by design: anyone can read them
from the app. What keeps each person's data private is the **Realtime Database rules**.
Please check them once in the Firebase console.

## 1. Realtime Database rules (the important one)

Firebase console → Build → Realtime Database → **Rules**. They should look like this:

```json
{
  "rules": {
    ".read": false,
    ".write": false,
    "expenses": {
      "users": {
        "$uid": {
          ".read": "auth != null && auth.uid === $uid",
          ".write": "auth != null && auth.uid === $uid"
        }
      }
    }
  }
}
```

This means: nobody can read or write anything, except a signed-in person in their own
`expenses/users/{their uid}` folder. The app only uses that folder.

Danger signs to fix at once: `".read": true`, `".write": true`, or `"auth != null"` without
`auth.uid === $uid` (that would let any signed-in Google account read everyone's data).

After saving, the **Rules Playground** on the same page can test it: a read of
`/expenses/users/someone-else` as another user must be **denied**.

## 2. Firestore and Storage

The app does not use Firestore or Storage. If either is turned on in the project, set its
rules to deny everything:

- Firestore → Rules: `allow read, write: if false;`
- Storage → Rules: `allow read, write: if false;`

## 3. Sign-in

Authentication → Sign-in method: only **Google** should be on. Authentication → Settings →
**Authorized domains**: only the app's own domains (the Vercel ones and localhost).

## The demo

The demo (try without signing in) never talks to Firebase at all, so it needs no rule and
must not get one. Do **not** turn on Anonymous sign-in for it.
