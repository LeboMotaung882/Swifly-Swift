// Products and settings shown in the shop. Replaced by the database version when Firebase is set up.
let products = productsData;
let settings = { ...defaultSettings };

// Global State Variables
let cart = [];
let currentCategory = 'All Products';
let currentPage = 'home'; // 'home', 'cart', 'contact'
let searchQuery = '';
let isMobileNavOpen = false;

// Color Palette (Tailwind classes for consistency)
const colors = {
    primaryLight: 'bg-blue-50',
    primaryDark: 'text-blue-800',
    secondaryLight: 'bg-pink-50',
    secondaryDark: 'text-pink-800',
    accentBlue: 'bg-blue-500 hover:bg-blue-600',
    accentPink: 'bg-pink-500 hover:bg-pink-600',
    borderBlue: 'border-blue-200',
    borderPink: 'border-pink-200',
    textMuted: 'text-gray-500',
    shadow: 'shadow-md',
    rounded: 'rounded-lg',
    transition: 'transition-all duration-300 ease-in-out',
};

// --- Utility Functions ---

// Make text safe to place inside HTML
function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Make an image address safe inside url('...')
function cssUrl(value) {
    return String(value ?? '').replace(/['"()\\\s<>]/g, c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'));
}

// The price the customer pays (sale price if there is one)
function priceOf(product) {
    return product.salePrice > 0 && product.salePrice < product.price ? product.salePrice : product.price;
}

function priceHtml(product) {
    const now = `R${priceOf(product).toFixed(2)}`;
    return priceOf(product) < product.price
        ? `${now} <span class="text-sm font-normal text-gray-500 line-through">R${product.price.toFixed(2)}</span>`
        : now;
}

function addButtonHtml(product, sizeClasses) {
    if (product.inStock === false) {
        return `<button disabled class="bg-gray-200 text-gray-600 ${sizeClasses} ${colors.rounded} font-semibold w-full cursor-not-allowed mt-auto">Out of stock</button>`;
    }
    return `<button onclick="addToCart('${esc(product.id)}')" class="${colors.accentBlue} text-white ${sizeClasses} ${colors.rounded} font-semibold ${colors.shadow} ${colors.transition} hover:opacity-90 w-full mt-auto">Add to Cart</button>`;
}

// Get unique categories from the products
function getCategories() {
    const categoriesSet = new Set(products.map(p => p.category));
    return ['All Products', ...Array.from(categoriesSet)];
}

// Filter products based on currentCategory and search query
function getFilteredProducts() {
    // A search looks through the whole shop, not only the open category
    let filtered = currentCategory === 'All Products' || searchQuery
        ? products
        : products.filter(product => product.category === currentCategory);
    
    if (searchQuery.trim()) {
        filtered = filtered.filter(product => 
            product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            product.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
            product.category.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }
    
    return filtered;
}

// Get trending products
function getTrendingProducts() {
    return products.filter(p => p.trending);
}

// Get best selling products
function getBestSellingProducts() {
    return products.filter(p => p.bestSeller);
}

// --- Mobile Navigation Functions ---

function toggleMobileNav() {
    isMobileNavOpen = !isMobileNavOpen;
    const overlay = document.getElementById('mobile-nav-overlay');
    const nav = document.getElementById('mobile-nav');
    
    if (isMobileNavOpen) {
        overlay.classList.add('active');
        nav.classList.add('active');
        document.body.style.overflow = 'hidden';
    } else {
        overlay.classList.remove('active');
        nav.classList.remove('active');
        document.body.style.overflow = '';
    }
}

function toggleMobileSearch() {
    const mobileSearch = document.getElementById('mobile-search');
    mobileSearch.classList.toggle('hidden');
    if (!mobileSearch.classList.contains('hidden')) {
        document.getElementById('mobile-search-input').focus();
    }
}

// --- Search Functions ---

function handleSearch(query) {
    searchQuery = query.trim();

    if (searchQuery) {
        showSearchSuggestions(searchQuery);
    } else {
        hideSearchResults();
    }

    navigateTo('home');
}

function showSearchSuggestions(query) {
    const searchResults = document.getElementById('search-results');
    if (!searchResults) return;
    
    const suggestions = products.filter(product => 
        product.name.toLowerCase().includes(query.toLowerCase()) ||
        product.category.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 5);

    if (suggestions.length > 0) {
        let html = '';
        suggestions.forEach(product => {
            html += `
                <div class="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0" 
                     onclick="selectSearchSuggestion('${esc(product.id)}')">
                    <div class="flex items-center">
                        <div class="w-8 h-8 rounded mr-3 bg-white flex items-center justify-center overflow-hidden">
                            <img src="${esc(product.image)}" alt="${esc(product.name)}" class="w-full h-full object-contain"
                                 onerror="this.onerror=null;this.src='images/placeholder-product.jpg';">
                        </div>
                        <div>
                            <div class="font-medium text-sm">${esc(product.name)}</div>
                            <div class="text-xs text-gray-500">R${priceOf(product).toFixed(2)} • ${esc(product.category)}</div>
                        </div>
                    </div>
                </div>
            `;
        });
        searchResults.innerHTML = html;
        searchResults.classList.remove('hidden');
    } else {
        searchResults.innerHTML = '<div class="p-3 text-gray-500 text-sm">No products found</div>';
        searchResults.classList.remove('hidden');
    }
}

function selectSearchSuggestion(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    document.getElementById('search-input').value = product.name;
    document.getElementById('mobile-search-input').value = product.name;
    searchQuery = product.name;
    hideSearchResults();
    navigateTo('home');
}

function hideSearchResults() {
    const searchResults = document.getElementById('search-results');
    if (searchResults) {
        searchResults.classList.add('hidden');
    }
}

// --- Cart Management Functions ---

function saveCart() {
    try {
        localStorage.setItem('swifly-cart', JSON.stringify(cart.map(({ id, quantity }) => ({ id, quantity }))));
    } catch (e) { /* storage unavailable: the cart lasts until the page is closed */ }
}

// Only ids and quantities are saved, so prices are always the current ones
function loadCart() {
    try {
        const saved = JSON.parse(localStorage.getItem('swifly-cart')) || [];
        cart = saved.flatMap(({ id, quantity }) => {
            const product = products.find(p => p.id === id && p.inStock !== false);
            return product && quantity > 0 ? [{ ...product, quantity }] : [];
        });
    } catch (e) {
        cart = [];
    }
}

function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    const existingItem = cart.find(item => item.id === product.id);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    updateCartUI();
    showNotification(`${product.name} added to cart!`, 'success');
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    updateCartUI();
    if (cart.length === 0 && currentPage === 'cart') {
        navigateTo('home');
    } else if (currentPage === 'cart') {
        renderCartPage();
    }
}

function updateQuantity(productId, newQuantity) {
    if (newQuantity < 1) {
        removeFromCart(productId);
        return;
    }
    const item = cart.find(item => item.id === productId);
    if (item) item.quantity = newQuantity;
    updateCartUI();
    renderCartPage();
}

function clearCart(message = 'Cart cleared!', type = 'info') {
    cart = [];
    updateCartUI();
    navigateTo('home');
    showNotification(message, type);
}

// --- Notification System ---

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `fixed top-20 right-4 z-50 p-4 rounded-lg shadow-lg max-w-sm transform transition-all duration-300 translate-x-full`;
    
    const bgColor = type === 'success' ? 'bg-green-500' : 
                   type === 'error' ? 'bg-red-500' : 
                   'bg-blue-500';
    
    notification.classList.add(bgColor, 'text-white');
    notification.innerHTML = `
        <div class="flex items-center justify-between">
            <span>${esc(message)}</span>
            <button onclick="this.parentElement.parentElement.remove()" class="ml-2 text-white hover:text-gray-200">
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"></path>
                </svg>
            </button>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.classList.remove('translate-x-full');
    }, 10);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        notification.classList.add('translate-x-full');
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 300);
    }, 3000);
}

// --- UI Rendering Functions ---

function updateCartUI() {
    saveCart();
    const cartCountSpan = document.getElementById('cart-count');
    const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
    if (totalItems > 0) {
        cartCountSpan.textContent = totalItems;
        cartCountSpan.classList.remove('hidden');
    } else {
        cartCountSpan.classList.add('hidden');
    }
}

function updateBreadcrumb() {
    const breadcrumb = document.getElementById('breadcrumb');
    const breadcrumbCurrent = document.getElementById('breadcrumb-current');
    
    if (currentPage === 'home') {
        if (searchQuery) {
            breadcrumbCurrent.textContent = `Search: "${searchQuery}"`;
            breadcrumb.classList.remove('hidden');
        } else if (currentCategory !== 'All Products') {
            breadcrumbCurrent.textContent = currentCategory;
            breadcrumb.classList.remove('hidden');
        } else {
            breadcrumb.classList.add('hidden');
        }
    } else if (currentPage === 'cart') {
        breadcrumbCurrent.textContent = 'Shopping Cart';
        breadcrumb.classList.remove('hidden');
    } else if (currentPage === 'contact') {
        breadcrumbCurrent.textContent = 'Contact Us';
        breadcrumb.classList.remove('hidden');
    }
}

function renderNavbar() {
    const categoryButtonsContainer = document.getElementById('category-buttons');
    const mobileCategories = document.getElementById('mobile-categories');
    
    if (!categoryButtonsContainer || !mobileCategories) return;
    
    categoryButtonsContainer.innerHTML = '';
    mobileCategories.innerHTML = '';
    
    const categories = getCategories();

    categories.forEach(category => {
        // Desktop button
        const button = document.createElement('button');
        button.textContent = category;
        button.className = `px-4 py-2 ${colors.rounded} font-medium ${colors.transition}`;

        button.onclick = () => {
            currentCategory = category;
            searchQuery = '';
            document.getElementById('search-input').value = '';
            document.getElementById('mobile-search-input').value = '';
            navigateTo('home');
            updateActiveNavButton();
        };

        if (category === currentCategory && !searchQuery) {
            button.classList.add(...colors.accentPink.split(' '), 'text-white', ...colors.shadow.split(' '));
        } else {
            button.classList.add('bg-white', colors.primaryDark, 'border', colors.borderPink, 'hover:bg-pink-500', 'hover:text-white');
        }
        categoryButtonsContainer.appendChild(button);

        // Mobile link
        const mobileLink = document.createElement('a');
        mobileLink.href = '#';
        mobileLink.textContent = category;
        mobileLink.className = 'block px-3 py-2 rounded-lg hover:bg-blue-50 text-blue-700 text-sm';
        mobileLink.onclick = (e) => {
            e.preventDefault();
            currentCategory = category;
            searchQuery = '';
            navigateTo('home');
            toggleMobileNav();
        };
        mobileCategories.appendChild(mobileLink);
    });
}

function updateActiveNavButton() {
    document.querySelectorAll('#category-buttons button').forEach(btn => {
        btn.classList.remove(...colors.accentPink.split(' '), 'text-white', ...colors.shadow.split(' '));
        btn.classList.add('bg-white', colors.primaryDark, 'border', colors.borderPink, 'hover:bg-pink-500', 'hover:text-white');
    });
    
    const buttons = document.querySelectorAll('#category-buttons button');
    const categories = getCategories();
    const activeIndex = categories.indexOf(currentCategory);
    
    if (activeIndex >= 0 && buttons[activeIndex] && !searchQuery) {
        const activeButton = buttons[activeIndex];
        activeButton.classList.add(...colors.accentPink.split(' '), 'text-white', ...colors.shadow.split(' '));
        activeButton.classList.remove('bg-white', colors.primaryDark, 'border', colors.borderPink, 'hover:bg-pink-500', 'hover:text-white');
    }
}

function renderTrendingSection() {
    const trendingProducts = getTrendingProducts();
    const bestSellingProducts = getBestSellingProducts();
    
    if (trendingProducts.length === 0 && bestSellingProducts.length === 0) {
        return '';
    }

    let html = `
        <section id="trending-section" class="py-8 bg-gradient-to-r from-blue-50 to-pink-50">
            <div class="container mx-auto px-4">
                <h2 class="text-3xl font-bold text-center mb-8 text-blue-800">Featured Products</h2>
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
    `;

    // Trending Products
    if (trendingProducts.length > 0) {
        html += `
            <div>
                <h3 class="text-2xl font-semibold mb-4 text-pink-700 flex items-center">
                    <span class="inline-block w-2 h-2 bg-pink-500 rounded-full mr-2 trending-badge"></span>
                    Trending Now
                </h3>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        `;
        
        trendingProducts.slice(0, 4).forEach(product => {
            html += renderProductCard(product, true);
        });
        
        html += `</div></div>`;
    }

    // Best Selling Products
    if (bestSellingProducts.length > 0) {
        html += `
            <div>
                <h3 class="text-2xl font-semibold mb-4 text-blue-700 flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-yellow-500 mr-2" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                    </svg>
                    Best Sellers
                </h3>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        `;
        
        bestSellingProducts.slice(0, 4).forEach(product => {
            html += renderProductCard(product, false, true);
        });
        
        html += `</div></div>`;
    }

    html += `</div></div></section>`;
    return html;
}

function renderProductCard(product, isTrending = false, isBestSeller = false) {
    const badgeHtml = isTrending ? 
        `<span class="absolute top-2 left-2 bg-pink-500 text-white text-xs px-2 py-1 rounded-full trending-badge">Trending</span>` :
        isBestSeller ? 
        `<span class="absolute top-2 left-2 bg-yellow-500 text-white text-xs px-2 py-1 rounded-full">Best Seller</span>` : 
        '';

    return `
        <div class="
            ${colors.primaryLight} ${colors.rounded} ${colors.shadow} overflow-hidden
            flex flex-col p-4 text-center relative
            border ${colors.borderBlue}
            transform hover:scale-105 ${colors.transition}
        " data-product-id="${esc(product.id)}">
            ${badgeHtml}
            <div class="w-full h-48 mb-4 flex items-center justify-center bg-white ${colors.rounded} border ${colors.borderBlue} overflow-hidden">
                <img
                    src="${esc(product.image)}"
                    alt="${esc(product.name)}"
                    class="w-full h-full object-contain p-2"
                    onerror="this.onerror=null;this.src='images/placeholder-product.jpg';"
                />
            </div>
            <h3 class="text-sm font-semibold ${colors.primaryDark} mb-2 line-clamp-2">${esc(product.name)}</h3>
            <p class="text-lg font-bold ${colors.secondaryDark} mb-3">${priceHtml(product)}</p>
            ${addButtonHtml(product, 'px-3 py-2 text-sm')}
        </div>
    `;
}

function renderProductGrid() {
    const filteredProducts = getFilteredProducts();

    let title = currentCategory;
    if (searchQuery) {
        title = `Search Results for "${searchQuery}"`;
    }

    let productsHtml = `
        <h2 id="product-list-title" class="text-3xl font-bold mb-6 text-center ${colors.primaryDark} mt-6">
            ${esc(title)}
        </h2>
    `;

    if (filteredProducts.length === 0) {
        productsHtml += `
            <div class="text-center p-8">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-16 w-16 mx-auto text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.137 0-4.146-.832-5.657-2.343m0 0l-.707-.707A7.967 7.967 0 014 10a8 8 0 118 8c0-.896-.156-1.759-.445-2.57z" />
                </svg>
                <p class="text-xl ${colors.textMuted} mb-4">No products found</p>
                <button onclick="clearSearch()" class="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">
                    Clear Search
                </button>
            </div>
        `;
    } else {
        productsHtml += `<div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 p-6">`;
        filteredProducts.forEach(product => {
            productsHtml += `
                <div class="
                    ${colors.primaryLight} ${colors.rounded} ${colors.shadow} overflow-hidden
                    flex flex-col items-center p-4 text-center relative
                    border ${colors.borderBlue}
                    transform hover:scale-105 ${colors.transition}
                " data-product-id="${esc(product.id)}">
                    ${product.trending ? '<span class="absolute top-2 left-2 bg-pink-500 text-white text-xs px-2 py-1 rounded-full trending-badge">Trending</span>' : ''}
                    ${product.bestSeller ? '<span class="absolute top-2 right-2 bg-yellow-500 text-white text-xs px-2 py-1 rounded-full">Best Seller</span>' : ''}
                    
                    <div class="w-full h-48 mb-4 flex items-center justify-center bg-white ${colors.rounded} border ${colors.borderBlue} overflow-hidden">
                        <img
                            src="${esc(product.image)}"
                            alt="${esc(product.name)}"
                            class="w-full h-full object-contain p-2"
                            onerror="this.onerror=null;this.src='images/placeholder-product.jpg';"
                        />
                    </div>
                    <h3 class="text-lg font-semibold ${colors.primaryDark} mb-2">${esc(product.name)}</h3>
                    <p class="text-sm ${colors.textMuted} mb-3 line-clamp-2">${esc(product.description)}</p>
                    <p class="text-xl font-bold ${colors.secondaryDark} mb-3">${priceHtml(product)}</p>
                    ${addButtonHtml(product, 'px-4 py-2')}
                </div>
            `;
        });
        productsHtml += `</div>`;
    }
    return productsHtml;
}

function clearSearch() {
    searchQuery = '';
    document.getElementById('search-input').value = '';
    document.getElementById('mobile-search-input').value = '';
    hideSearchResults();
    navigateTo('home');
}

// Back to the front page with no category or search selected
function goHome() {
    currentCategory = 'All Products';
    clearSearch();
}

function renderHomePage() {
    const mainContentArea = document.getElementById('main-content-area');
    mainContentArea.innerHTML = '';

    // Hero Section HTML with the background style added
    const heroSectionHtml = `
        <section id="hero-section" class="relative w-full h-96 bg-cover bg-center flex items-center justify-center text-white" 
                 style="background-image: url('${cssUrl(settings.heroImage)}'); background-size: cover; background-position: center;">
            <div class="absolute inset-0 bg-black opacity-50"></div>
            <div class="relative z-10 text-center p-4">
                <h2 class="text-4xl sm:text-5xl font-bold mb-4">${esc(settings.heroTitle)}</h2>
                <p class="text-lg sm:text-xl mb-8">${esc(settings.heroSubtitle)}</p>
                <button onclick="scrollToTrending()" class="${colors.accentPink.split(' ').join(' ')} text-white px-8 py-3 ${colors.rounded} font-semibold ${colors.shadow} ${colors.transition} mr-4">
                    Shop Trending
                </button>
                <button onclick="scrollToProducts()" class="${colors.accentBlue.split(' ').join(' ')} text-white px-8 py-3 ${colors.rounded} font-semibold ${colors.shadow} ${colors.transition}">
                    Browse All
                </button>
            </div>
        </section>
    `;
    // While searching, show results straight away instead of below the banner
    if (!searchQuery) mainContentArea.insertAdjacentHTML('beforeend', heroSectionHtml);

    // Add trending section only if we're not searching and showing all products
    if (!searchQuery && currentCategory === 'All Products') {
        mainContentArea.insertAdjacentHTML('beforeend', renderTrendingSection());
    }

    // Append Product Grid below
    mainContentArea.insertAdjacentHTML('beforeend', renderProductGrid());

    if (!searchQuery) {
        mainContentArea.insertAdjacentHTML('beforeend', `<section class="container mx-auto px-4 py-8">${renderContactFormSection()}</section>`);
        attachContactForm();
    }
}

function renderCartPage() {
    const mainContentArea = document.getElementById('main-content-area');
    mainContentArea.innerHTML = '';

    const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
    const totalPrice = cart.reduce((total, item) => total + priceOf(item) * item.quantity, 0);

    const shipping = totalPrice >= settings.freeShippingFrom ? 0 : settings.shippingFee;
    const tax = totalPrice * settings.taxRate / 100;

    let cartHtml = `
        <div class="container mx-auto p-4">
            <h2 class="text-3xl font-bold mb-6 text-center ${colors.primaryDark}">Your Shopping Cart</h2>
    `;

    if (cart.length === 0) {
        cartHtml += `
            <div class="text-center p-8 ${colors.primaryLight} ${colors.rounded} ${colors.shadow} border ${colors.borderBlue} mx-auto max-w-lg">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-16 w-16 mx-auto text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <p class="text-xl ${colors.textMuted} mb-4">Your cart is empty.</p>
                <button
                    onclick="navigateTo('home')"
                    class="
                        ${colors.accentBlue} text-white px-6 py-3 ${colors.rounded}
                        font-semibold ${colors.shadow} ${colors.transition}
                        hover:opacity-90
                    "
                >
                    Continue Shopping
                </button>
            </div>
        `;
    } else {
        cartHtml += `
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <!-- Cart Items -->
                <div class="lg:col-span-2">
                    <div class="bg-white ${colors.rounded} ${colors.shadow} p-6 border ${colors.borderPink}">
                        ${cart.map(item => `
                            <div class="flex flex-wrap items-center justify-between gap-3 py-4 border-b border-gray-200 last:border-b-0">
                                <div class="flex items-center">
                                    <img
                                        src="${esc(item.image)}"
                                        alt="${esc(item.name)}"
                                        class="w-20 h-20 object-cover ${colors.rounded} mr-4 border ${colors.borderBlue}"
                                        onerror="this.onerror=null;this.src='images/placeholder-product.jpg';"
                                    />
                                    <div class="flex-grow">
                                        <h3 class="font-semibold ${colors.primaryDark}">${esc(item.name)}</h3>
                                        <p class="${colors.textMuted} text-sm">${esc(item.category)}</p>
                                        <p class="${colors.textMuted}">R${priceOf(item).toFixed(2)} each</p>
                                    </div>
                                </div>
                                <div class="flex items-center space-x-4">
                                    <div class="flex items-center border ${colors.borderBlue} ${colors.rounded}">
                                        <button
                                            onclick="updateQuantity('${esc(item.id)}', ${item.quantity - 1})"
                                            class="px-3 py-1 ${colors.accentPink.split(' ').join(' ')} text-white ${colors.rounded} ${colors.transition} hover:opacity-90"
                                        >
                                            -
                                        </button>
                                        <span class="px-3 ${colors.primaryDark}">${item.quantity}</span>
                                        <button
                                            onclick="updateQuantity('${esc(item.id)}', ${item.quantity + 1})"
                                            class="px-3 py-1 ${colors.accentPink.split(' ').join(' ')} text-white ${colors.rounded} ${colors.transition} hover:opacity-90"
                                        >
                                            +
                                        </button>
                                    </div>
                                    <div class="text-right">
                                        <div class="font-semibold ${colors.primaryDark}">R${(priceOf(item) * item.quantity).toFixed(2)}</div>
                                        <button
                                            onclick="removeFromCart('${esc(item.id)}')"
                                            class="text-red-500 hover:text-red-700 ${colors.transition} text-sm mt-1"
                                            title="Remove from cart"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <!-- Order Summary -->
                <div class="lg:col-span-1">
                    <div class="bg-white ${colors.rounded} ${colors.shadow} p-6 border ${colors.borderBlue} sticky top-24">
                        <h3 class="text-xl font-bold mb-4 ${colors.primaryDark}">Order Summary</h3>
                        <div class="space-y-2 mb-4">
                            <div class="flex justify-between">
                                <span class="${colors.textMuted}">Items (${totalItems})</span>
                                <span class="${colors.primaryDark}">R${totalPrice.toFixed(2)}</span>
                            </div>
                            <div class="flex justify-between">
                                <span class="${colors.textMuted}">Shipping</span>
                                <span class="text-green-600">${shipping === 0 ? 'Free' : `R${shipping.toFixed(2)}`}</span>
                            </div>
                            ${tax > 0 ? `<div class="flex justify-between">
                                <span class="${colors.textMuted}">Tax (${settings.taxRate}%)</span>
                                <span class="${colors.primaryDark}">R${tax.toFixed(2)}</span>
                            </div>` : ''}
                            <hr class="my-2">
                            <div class="flex justify-between font-bold text-lg">
                                <span class="${colors.primaryDark}">Total</span>
                                <span class="${colors.secondaryDark}">R${(totalPrice + tax + shipping).toFixed(2)}</span>
                            </div>
                        </div>
                        <button
                            onclick="clearCart('Proceeding to checkout! (This is a demo)', 'success')"
                            class="
                                ${colors.accentBlue.split(' ').join(' ')} text-white px-6 py-3 ${colors.rounded}
                                font-semibold ${colors.shadow} ${colors.transition}
                                hover:opacity-90 w-full mb-3
                            "
                        >
                            Proceed to Checkout
                        </button>
                        <button
                            onclick="navigateTo('home')"
                            class="
                                bg-gray-200 text-gray-700 px-6 py-3 ${colors.rounded}
                                font-semibold ${colors.transition}
                                hover:bg-gray-300 w-full mb-2
                            "
                        >
                            Continue Shopping
                        </button>
                        <button
                            onclick="clearCart()"
                            class="
                                bg-red-100 text-red-700 px-6 py-3 ${colors.rounded}
                                font-semibold ${colors.transition}
                                hover:bg-red-200 w-full text-sm
                            "
                        >
                            Clear Cart
                        </button>
                        
                        <!-- Disclaimer Section -->
                        <div class="mt-6 pt-4 border-t border-gray-200">
                            <h4 class="font-semibold text-sm ${colors.primaryDark} mb-2">Order Information:</h4>
                            <ul class="text-xs ${colors.textMuted} space-y-1">
                                <li>• <strong>Delivery:</strong> 3-5 business days (R${settings.shippingFee.toFixed(2)} fee for orders under R${settings.freeShippingFrom})</li>
                                <li>• <strong>Returns:</strong> 30-day return policy for unused items in original packaging</li>
                                <li>• By placing an order, you agree to our <a href="#" class="text-blue-600 hover:underline">Terms & Conditions</a></li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
    cartHtml += `</div>`;
    mainContentArea.innerHTML = cartHtml;
}

function renderContactFormSection() {
    return `
            <div class="max-w-2xl mx-auto bg-white rounded-xl shadow-md overflow-hidden p-6">
                <h2 class="text-3xl font-bold text-blue-800 mb-6 text-center">Contact Us</h2>
                
                <form id="contact-form" class="space-y-6">
                    <div>
                        <label for="name" class="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                        <input type="text" id="name" name="name" required 
                            class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition">
                    </div>
                    
                    <div>
                        <label for="email" class="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                        <input type="email" id="email" name="email" required 
                            class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition">
                    </div>
                    
                    <div>
                        <label for="subject" class="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                        <input type="text" id="subject" name="subject" required 
                            class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition">
                    </div>
                    
                    <div>
                        <label for="message" class="block text-sm font-medium text-gray-700 mb-1">Message</label>
                        <textarea id="message" name="message" rows="5" required 
                            class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"></textarea>
                    </div>
                    
                    <div class="flex justify-center">
                        <button type="submit" 
                            class="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition">
                            Send Message
                        </button>
                    </div>
                </form>
                
                <div id="form-success" class="hidden mt-6 p-4 bg-green-100 text-green-700 rounded-lg text-center">
                    Your email app should now be open with your message. Press send there to finish. If nothing opened, email us at ${esc(settings.contactEmail)}.
                </div>
            </div>
    `;
}

// The site has no mail server, so the form opens the visitor's email app with the message filled in
function attachContactForm() {
    document.getElementById('contact-form').addEventListener('submit', function (e) {
        e.preventDefault();
        const data = new FormData(this);
        const body = `${data.get('message')}\n\nFrom: ${data.get('name')} (${data.get('email')})`;
        window.location.href = `mailto:${settings.contactEmail}?subject=${encodeURIComponent(data.get('subject'))}&body=${encodeURIComponent(body)}`;
        document.getElementById('form-success').classList.remove('hidden');
    });
}

function renderContactPage() {
    const mainContentArea = document.getElementById('main-content-area');
    mainContentArea.innerHTML = `
        <div id="contact-page" class="container mx-auto px-4 py-8">
            ${renderContactFormSection()}

            <div class="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                <div class="bg-white p-6 rounded-xl shadow-md">
                    <h3 class="text-xl font-semibold text-blue-800 mb-4">Our Location</h3>
                    <div class="flex items-start">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-blue-600 mr-3 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <p>${esc(settings.address).replace(/\n/g, '<br>')}</p>
                    </div>
                </div>
                
                <div class="bg-white p-6 rounded-xl shadow-md">
                    <h3 class="text-xl font-semibold text-blue-800 mb-4">Contact Information</h3>
                    <div class="space-y-3">
                        <div class="flex items-center">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-blue-600 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                            <span>${esc(settings.contactEmail)}</span>
                        </div>
                        <div class="flex items-center">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-blue-600 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                            </svg>
                            <span>${esc(settings.contactPhone)}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    attachContactForm();
}

// --- Navigation Function ---

function navigateTo(page) {
    if (page !== 'home') hideSearchResults();
    window.scrollTo(0, 0);
    currentPage = page;
    if (currentPage === 'home') {
        document.getElementById('main-navbar').style.display = '';
        renderHomePage();
    } else if (currentPage === 'cart') {
        document.getElementById('main-navbar').style.display = 'none';
        renderCartPage();
    } else if (currentPage === 'contact') {
        document.getElementById('main-navbar').style.display = 'none';
        renderContactPage();
    }
    updateCartUI();
    updateBreadcrumb();
    updateActiveNavButton();
}

// --- Scroll Functions ---

function scrollToProducts() {
    const productListTitle = document.getElementById('product-list-title');
    if (productListTitle) {
        productListTitle.scrollIntoView({ behavior: 'smooth' });
    }
}

function scrollToTrending() {
    const trendingSection = document.getElementById('trending-section');
    if (trendingSection) {
        trendingSection.scrollIntoView({ behavior: 'smooth' });
    } else {
        goHome();
        setTimeout(() => {
            const section = document.getElementById('trending-section');
            if (section) {
                section.scrollIntoView({ behavior: 'smooth' });
            }
        }, 100);
    }
}

// --- Initialization ---

// Fill in the footer from the store settings
function renderFooterSettings() {
    document.querySelectorAll('[data-setting]').forEach(el => {
        el.textContent = settings[el.dataset.setting];
    });
}

// Load products and settings from Firebase. Without a Firebase config the built-in list is used.
async function loadStoreData() {
    if (!firebaseConfig.apiKey) return;
    const { fetchStore } = await import('./store-data.js');
    const store = await fetchStore(firebaseConfig);
    settings = { ...defaultSettings, ...store.settings };
    if (store.ready) products = store.products;
}

async function initApp() {
    document.getElementById('current-year').textContent = new Date().getFullYear();

    // Menu links use href="#": stop them jumping to the top of the page
    document.addEventListener('click', (e) => {
        if (e.target.closest('a[href="#"]')) e.preventDefault();
    });

    try {
        await loadStoreData();
    } catch (error) {
        console.error('Could not load the shop:', error);
        document.getElementById('main-content-area').innerHTML =
            '<p class="text-center p-16 text-gray-600">We could not load the products. Please check your connection and refresh the page.</p>';
        return;
    }

    loadCart();
    renderFooterSettings();
    renderNavbar();
    navigateTo('home');
}

// Run initialization when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', initApp);
