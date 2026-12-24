# Setting up the admin page

Do this once. It takes place at https://console.firebase.google.com. Menu names there can change slightly over time.

1. **Open your project.** Choose the one behind swifly-fare.firebaseapp.com, or create a new one.
2. **Connect the site.** In Project settings > General > Your apps, add a Web app (the `</>` icon), or open the one you have. Copy `apiKey`, `authDomain`, `projectId` and `appId` into `firebase-config.js`, between the quotes.
3. **Create your login.** Open Authentication, turn on the Email/Password sign-in method, then in Users add yourself with a strong password. Copy the **User UID** shown next to your name.
4. **Create the database.** Open Firestore Database and create one in production mode. If asked, keep the database ID `(default)`.
5. **Protect it.** In the Firestore Rules tab, replace everything with the contents of `firestore.rules` and publish. If this project already uses Firestore for something else, merge the rules instead of replacing them.
6. **Make yourself an admin.** In the Firestore Data tab, start a collection called `admins`. Paste your User UID as the Document ID, and add any field, for example `name` = your name.
7. **Upload the site files** to GitHub (and to Firebase Hosting, if you use that address).
8. **Import your products.** Open `/admin.html` on your site, sign in, and click **Import products**.

To add another admin, repeat steps 3 and 6 for them. To remove one, delete their document in `admins`.

## Good to know

- Changes appear in the shop when a customer opens or refreshes the page.
- After importing, edit products only in the admin page. `products.js` is no longer used by the shop.
- Pictures are shrunk automatically and stored in the database, so you do not need Firebase Storage.
- Each shop visit reads every visible product once. Watch the Usage tab in Firestore against your plan's daily limit as traffic grows.
