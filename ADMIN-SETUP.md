# Setting up the admin page

Do this once, in this order, at https://console.firebase.google.com in the swifly-fare project.

1. **Admin account.** In Authentication > Users, check that `admin@swifly-fare.com` exists. If not, click Add user and create it with a strong password. Email/Password must be turned on under Sign-in method.
2. **Rules.** In Firestore > Rules, replace everything with the contents of `firestore.rules` and publish. These are your existing rules plus one new block for store settings.
3. **Upload** the contents of this folder to GitHub.
4. **Import.** Open `/admin.html` on your site, sign in and click Import.

## Good to know

- To publish to swifly-fare.firebaseapp.com, run `npx firebase-tools deploy --only hosting,firestore:rules` in this folder. It publishes the site and the rules together.
- Until the rules are published, the shop shows the built-in products and the admin page cannot load.
- Changes appear in the shop when a customer opens or refreshes the page.
- After importing, edit products only in the admin page. `products.js` is no longer used by the shop.
- Hidden products do not show in the shop, but their details are not secret.
- Products already in the database from an older version appear as hidden. Check them, then tick "In shop".
- Pictures are shrunk and stored in the database, so Firebase Storage is not needed.
