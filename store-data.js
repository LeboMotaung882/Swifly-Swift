// Reads the products and store settings customers are allowed to see.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getFirestore, collection, doc, getDoc, getDocs, query, where } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore-lite.js';

export async function fetchStore(config) {
    const db = getFirestore(initializeApp(config));
    const [settingsDoc, productDocs] = await Promise.all([
        getDoc(doc(db, 'settings', 'store')).catch(error => {
            // Rules not published yet: use the built-in products and settings
            if (error.code === 'permission-denied') return null;
            throw error;
        }),
        getDocs(query(collection(db, 'products'), where('active', '==', true))),
    ]);
    const settings = settingsDoc?.exists() ? settingsDoc.data() : {};
    const products = productDocs.docs
        .map(d => ({ ...d.data(), id: d.id }))
        .sort((a, b) => a.order - b.order);
    // "useDatabase" is switched on by the first import or first product added in admin.html
    return { settings, products, ready: settings.useDatabase === true };
}
