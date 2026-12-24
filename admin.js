import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, writeBatch } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore-lite.js';

const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PLACEHOLDER = 'images/placeholder-product.jpg';

let auth, db;
let products = [];
let settings = { ...defaultSettings };
let selected = new Set();
let editing = null;      // product open in the editor, or null for a new one
let productImage = '';   // picture chosen in the editor
let heroImage = '';

// --- Helpers ---

function toast(text, bad = false) {
    $('toast').textContent = text;
    $('toast').className = bad ? 'bad' : '';
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { $('toast').textContent = ''; }, bad ? 8000 : 3000);
}

function show(view) {
    for (const id of ['message-view', 'login-view', 'admin-view']) $(id).hidden = id !== view;
}

function showMessage(text, canSignOut = false) {
    $('message').textContent = text;
    $('message-signout').hidden = !canSignOut;
    show('message-view');
}

// Accepts 1999.90, 1999,90, 1 999,90, 1,999.90 and R45. Returns NaN if it is not a number.
function parseMoney(text) {
    let t = String(text).replace(/[R\s]/gi, '');
    if (t.includes('.')) t = t.replace(/,/g, '');
    else if (/,\d{1,2}$/.test(t)) t = t.replace(/,(?=\d{1,2}$)/, '.').replace(/,/g, '');
    else t = t.replace(/,/g, '');
    return /^-?\d+(\.\d+)?$/.test(t) ? Math.round(Number(t) * 100) / 100 : NaN;
}

function checkPrices(price, salePrice) {
    if (!(price > 0)) return 'Enter a price above 0, for example 49.99.';
    if (salePrice !== null && !(salePrice > 0 && salePrice < price)) return 'The sale price must be above 0 and lower than the normal price.';
    return '';
}

// Runs a save, and reports a failure instead of losing it silently
async function attempt(work, done) {
    try {
        await work();
        if (done) toast(done);
        return true;
    } catch (error) {
        console.error(error);
        toast(error.code === 'permission-denied'
            ? 'Not saved: Firebase refused the change. Check that firestore.rules is published.'
            : 'Not saved. Check your connection and try again.', true);
        return false;
    }
}

// Shrinks a photo so it loads quickly and fits in the database
async function shrinkImage(file, maxSide, maxLength) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.65, 0.45, 0.3]) {
        const data = canvas.toDataURL('image/jpeg', quality);
        if (data.length <= maxLength) return data;
    }
    throw new Error('Image too large');
}

async function pickImage(input, preview, maxSide, maxLength) {
    if (!input.files[0]) return null;
    try {
        const data = await shrinkImage(input.files[0], maxSide, maxLength);
        preview.src = data;
        return data;
    } catch (error) {
        input.value = '';
        toast('That picture could not be used. Try a JPG or PNG.', true);
        return null;
    }
}

// Products saved by an older version of the shop may lack some fields.
// They start hidden, so you can check them before customers see them.
function tidy(p) {
    const price = Number(p.price) || 0;
    const sale = Number(p.salePrice);
    return {
        ...p, price,
        name: String(p.name || 'Unnamed product'),
        category: String(p.category || 'Other'),
        description: String(p.description || ''),
        salePrice: sale > 0 && sale < price ? sale : null,
        active: p.active === true,
        inStock: p.inStock !== false,
        order: Number(p.order) || 0,
    };
}

// --- Saving ---

const withoutId = ({ id, ...data }) => data;

// Saves and deletes together: either everything succeeds or nothing changes
async function commit(changed, removed = [], extra = null) {
    const batch = writeBatch(db);
    changed.forEach(p => batch.set(doc(db, 'products', p.id), withoutId(p)));
    removed.forEach(id => batch.delete(doc(db, 'products', id)));
    if (extra) batch.set(doc(db, 'settings', 'store'), extra, { merge: true });
    await batch.commit();
    const byId = new Map(products.map(p => [p.id, p]));
    changed.forEach(p => byId.set(p.id, p));
    removed.forEach(id => { byId.delete(id); selected.delete(id); });
    products = [...byId.values()].sort((a, b) => a.order - b.order);
    if (extra) settings = { ...settings, ...extra };
}

// --- Product list ---

function visibleProducts() {
    const text = $('search').value.trim().toLowerCase();
    const category = $('filter-category').value;
    const status = $('filter-status').value;
    return products.filter(p =>
        (!text || `${p.name} ${p.description} ${p.category}`.toLowerCase().includes(text)) &&
        (!category || p.category === category) &&
        (!status || { live: p.active, hidden: !p.active, out: !p.inStock, sale: p.salePrice !== null }[status]));
}

function render() {
    const categories = [...new Set(products.map(p => p.category))];
    const current = $('filter-category').value;
    $('filter-category').innerHTML = '<option value="">All categories</option>' + categories.map(c => `<option>${esc(c)}</option>`).join('');
    $('filter-category').value = categories.includes(current) ? current : '';
    $('categories').innerHTML = categories.map(c => `<option value="${esc(c)}">`).join('');

    $('import-box').hidden = settings.useDatabase === true;
    $('import').textContent = `Import ${productsData.length} products`;

    const list = visibleProducts();
    $('rows').innerHTML = list.map(p => `
        <tr data-id="${esc(p.id)}">
            <td><input type="checkbox" data-act="select" aria-label="Select ${esc(p.name)}" ${selected.has(p.id) ? 'checked' : ''}></td>
            <td><img src="${esc(p.image || PLACEHOLDER)}" alt="" loading="lazy" class="${p.active ? '' : 'off'}"></td>
            <td><div class="name">${esc(p.name)}</div><div class="muted">${esc(p.category)}${p.trending ? ' · Trending' : ''}${p.bestSeller ? ' · Best seller' : ''}</div></td>
            <td data-label="Price (R)"><input class="price" data-act="price" inputmode="decimal" aria-label="Price of ${esc(p.name)}" value="${p.price.toFixed(2)}"></td>
            <td data-label="Sale price (R)"><input class="price" data-act="salePrice" inputmode="decimal" aria-label="Sale price of ${esc(p.name)}" placeholder="None" value="${p.salePrice === null ? '' : p.salePrice.toFixed(2)}"></td>
            <td data-label="In stock"><input type="checkbox" data-act="inStock" aria-label="${esc(p.name)} in stock" ${p.inStock ? 'checked' : ''}></td>
            <td data-label="In shop"><input type="checkbox" data-act="active" aria-label="Show ${esc(p.name)} in shop" ${p.active ? 'checked' : ''}></td>
            <td class="row-actions"><button class="btn" data-act="edit">Edit</button> <button class="btn danger" data-act="delete">Delete</button></td>
        </tr>`).join('');
    $('count').textContent = products.length ? `Showing ${list.length} of ${products.length} products` : 'No products yet.';
    renderSelection();
}

// Bulk actions only ever touch products that are ticked and currently shown
const selectedProducts = () => visibleProducts().filter(p => selected.has(p.id));

function renderSelection() {
    const shown = visibleProducts();
    const count = selectedProducts().length;
    $('bulk').hidden = count === 0;
    $('bulk-count').textContent = `${count} selected`;
    $('select-all').checked = count > 0 && count === shown.length;
}

const productOf = el => products.find(p => p.id === el.closest('tr').dataset.id);

$('rows').addEventListener('change', async e => {
    const act = e.target.dataset.act;
    const product = productOf(e.target);
    if (act === 'select') {
        if (e.target.checked) selected.add(product.id); else selected.delete(product.id);
        renderSelection();
        return;
    }
    const next = { ...product };
    if (act === 'inStock' || act === 'active') {
        next[act] = e.target.checked;
    } else {
        next[act] = act === 'salePrice' && !e.target.value.trim() ? null : parseMoney(e.target.value);
        const problem = checkPrices(next.price, next.salePrice);
        if (problem) {
            toast(problem, true);
            e.target.value = product[act] === null ? '' : product[act].toFixed(2);
            return;
        }
    }
    e.target.disabled = true;
    const saved = await attempt(() => commit([next]), `${product.name} saved`);
    e.target.disabled = false;
    const now = saved ? next : product;
    if (e.target.type === 'checkbox') e.target.checked = now[act];
    else e.target.value = now[act] === null ? '' : now[act].toFixed(2);
});

$('rows').addEventListener('click', async e => {
    const act = e.target.dataset.act;
    if (act === 'edit') openEditor(productOf(e.target));
    if (act === 'delete') {
        const product = productOf(e.target);
        if (!confirm(`Delete "${product.name}"? This cannot be undone. To take it off the shop for now, untick "In shop" instead.`)) return;
        if (await attempt(() => commit([], [product.id]), `${product.name} deleted`)) render();
    }
});

$('select-all').addEventListener('change', e => {
    visibleProducts().forEach(p => e.target.checked ? selected.add(p.id) : selected.delete(p.id));
    render();
});
for (const id of ['search', 'filter-category', 'filter-status']) $(id).addEventListener('input', render);

$('bulk').addEventListener('click', async e => {
    const action = e.target.dataset.bulk;
    if (!action) return;
    const items = selectedProducts();
    let changed = [], removed = [];
    if (action === 'price') {
        const percent = parseMoney($('bulk-percent').value);
        if (!percent || percent <= -100) return toast('Enter a percentage such as 10 or -10.', true);
        const adjust = n => Math.round(n * (100 + percent)) / 100;
        changed = items.map(p => ({ ...p, price: adjust(p.price), salePrice: p.salePrice === null ? null : adjust(p.salePrice) }));
        const broken = changed.find(p => checkPrices(p.price, p.salePrice));
        if (broken) return toast(`Nothing changed: the new price of ${broken.name} would not be valid.`, true);
        const first = items[0];
        if (!confirm(`${percent > 0 ? 'Raise' : 'Lower'} the price of ${items.length} product(s) by ${Math.abs(percent)}%?\n\nExample: ${first.name} goes from R${first.price.toFixed(2)} to R${changed[0].price.toFixed(2)}.`)) return;
    } else if (action === 'delete') {
        if (!confirm(`Delete ${items.length} product(s)? This cannot be undone.`)) return;
        removed = items.map(p => p.id);
    } else {
        const change = { show: { active: true }, hide: { active: false }, in: { inStock: true }, out: { inStock: false } }[action];
        changed = items.map(p => ({ ...p, ...change }));
    }
    e.target.disabled = true;
    const saved = await attempt(() => commit(changed, removed), `${items.length} product(s) updated`);
    e.target.disabled = false;
    if (saved) {
        selected.clear();
        $('bulk-percent').value = '';
        render();
    }
});

$('import').addEventListener('click', async e => {
    e.target.disabled = true;
    // Never overwrite a product that is already in the database
    const existing = new Set(products.map(p => p.id));
    const items = productsData.map((p, order) => ({ ...p, salePrice: null, active: true, inStock: true, order })).filter(p => !existing.has(p.id));
    if (await attempt(() => commit(items, [], { useDatabase: true }), `${items.length} products imported`)) render();
    e.target.disabled = false;
});

// --- Add and edit ---

function openEditor(product) {
    editing = product;
    productImage = product?.image || PLACEHOLDER;
    const f = $('product-form');
    f.reset();
    const values = product || { active: true, inStock: true };
    for (const name of ['name', 'description', 'category']) f.elements[name].value = values[name] || '';
    f.elements.price.value = product ? product.price.toFixed(2) : '';
    f.elements.salePrice.value = product && product.salePrice !== null ? product.salePrice.toFixed(2) : '';
    for (const name of ['active', 'inStock', 'trending', 'bestSeller']) f.elements[name].checked = !!values[name];
    $('image-preview').src = productImage;
    $('editor-title').textContent = product ? 'Edit product' : 'Add product';
    $('form-error').textContent = '';
    $('editor').showModal();
}

$('add').addEventListener('click', () => openEditor(null));
$('cancel').addEventListener('click', () => $('editor').close());
$('image-file').addEventListener('change', async e => {
    productImage = await pickImage(e.target, $('image-preview'), 700, 300000) || productImage;
});

$('product-form').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target.elements;
    const price = parseMoney(f.price.value);
    const salePrice = f.salePrice.value.trim() ? parseMoney(f.salePrice.value) : null;
    const name = f.name.value.trim(), category = f.category.value.trim();
    const problem = !name || !category ? 'Enter a name and a category.' : checkPrices(price, salePrice);
    $('form-error').textContent = problem;
    if (problem) return;
    const product = {
        id: editing?.id || doc(collection(db, 'products')).id,
        order: editing?.order ?? Date.now(),
        name, category, price, salePrice,
        description: f.description.value.trim(),
        image: productImage,
        active: f.active.checked, inStock: f.inStock.checked, trending: f.trending.checked, bestSeller: f.bestSeller.checked,
    };
    const button = e.target.querySelector('.primary');
    button.disabled = true;
    const saved = await attempt(() => commit([product], [], settings.useDatabase ? null : { useDatabase: true }), `${name} saved`);
    button.disabled = false;
    if (saved) {
        $('editor').close();
        render();
    } else {
        $('form-error').textContent = 'Not saved. Your changes are still here, so you can try again.';
    }
});

// --- Store settings ---

const settingNames = ['heroTitle', 'heroSubtitle', 'shippingFee', 'freeShippingFrom', 'taxRate', 'contactEmail', 'contactPhone', 'address'];

function fillSettings() {
    settingNames.forEach(name => { $('settings-form').elements[name].value = settings[name]; });
    heroImage = settings.heroImage;
    $('hero-preview').src = heroImage;
}

$('hero-file').addEventListener('change', async e => {
    heroImage = await pickImage(e.target, $('hero-preview'), 1600, 700000) || heroImage;
});

$('settings-form').addEventListener('submit', async e => {
    e.preventDefault();
    const next = { heroImage };
    settingNames.forEach(name => { next[name] = e.target.elements[name].value.trim(); });
    for (const name of ['shippingFee', 'freeShippingFrom', 'taxRate']) {
        next[name] = parseMoney(next[name]);
        if (!(next[name] >= 0)) return toast('Delivery and tax must be numbers, 0 or more.', true);
    }
    const button = e.target.querySelector('.primary');
    button.disabled = true;
    if (await attempt(() => setDoc(doc(db, 'settings', 'store'), next, { merge: true }), 'Settings saved')) settings = { ...settings, ...next };
    button.disabled = false;
});

document.querySelectorAll('.tab').forEach(tab => tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.toggleAttribute('aria-current', false));
    tab.setAttribute('aria-current', 'page');
    $('tab-products').hidden = tab.dataset.tab !== 'products';
    $('tab-settings').hidden = tab.dataset.tab !== 'settings';
}));

// --- Sign in ---

$('login-form').addEventListener('submit', async e => {
    e.preventDefault();
    $('login-error').textContent = '';
    const button = e.target.querySelector('.primary');
    button.disabled = true;
    try {
        await signInWithEmailAndPassword(auth, e.target.elements.email.value.trim(), e.target.elements.password.value);
        e.target.reset();
    } catch (error) {
        console.error(error);
        $('login-error').textContent = {
            'auth/network-request-failed': 'No connection. Check your internet and try again.',
            'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
            'auth/invalid-credential': 'Wrong email or password.',
            'auth/wrong-password': 'Wrong email or password.',
            'auth/user-not-found': 'Wrong email or password.',
        }[error.code] || `Could not sign in (${error.code}).`;
    }
    button.disabled = false;
});

$('forgot').addEventListener('click', async () => {
    const field = $('login-form').elements.email;
    if (!field.reportValidity()) return;
    try {
        await sendPasswordResetEmail(auth, field.value.trim());
        toast('If that account exists, a reset email is on its way.');
    } catch (error) {
        toast('Could not send the reset email. Try again later.', true);
    }
});

const leave = () => signOut(auth);
$('signout').addEventListener('click', leave);
$('message-signout').addEventListener('click', leave);

async function onUser(user) {
    if (!user) {
        products = [];
        selected.clear();
        render();
        return show('login-view');
    }
    if (user.email.toLowerCase() !== adminEmail) {
        return showMessage(`${user.email} is not the admin account. Sign out, then sign in as ${adminEmail}.`, true);
    }
    showMessage('Loading your shop…');
    try {
        const [settingsDoc, productDocs] = await Promise.all([getDoc(doc(db, 'settings', 'store')), getDocs(collection(db, 'products'))]);
        settings = { ...defaultSettings, ...settingsDoc.data() };
        products = productDocs.docs.map(d => tidy({ ...d.data(), id: d.id })).sort((a, b) => a.order - b.order);
        fillSettings();
        render();
        show('admin-view');
    } catch (error) {
        console.error(error);
        showMessage(error.code === 'permission-denied'
            ? 'Firebase refused access. Publish the contents of firestore.rules in the Firebase console, then refresh this page.'
            : 'Could not load your shop. Check your connection, and that the Firestore database has been created, then refresh.', true);
    }
}

if (!firebaseConfig.apiKey) {
    showMessage('The admin page is not connected yet. Follow ADMIN-SETUP.md to connect it to Firebase.');
} else {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    onAuthStateChanged(auth, onUser);
}
