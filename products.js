// Starting product list. Once Firebase is set up and the products are imported,
// the shop uses the database instead and you manage everything in admin.html.
const productsData = [
    // Category: Home Essentials
    { id: 'he001', name: 'Smart Bulb', price: 47.00, image: 'images/he001.jpeg', category: 'Home Essentials', description: 'Energy efficient LED light bulb.', trending: true, bestSeller: false },
    { id: 'he002', name: 'Portable Handheld Vacuum', price: 299.99, image: 'images/he002.jpg', category: 'Home Essentials', description: 'Lightweight and powerful vacuum for quick clean-ups around the house.', trending: false, bestSeller: true },
    { id: 'he003', name: 'Automatic Soap Dispenser', price: 250.00, image: 'images/he003.jpeg', category: 'Home Essentials', description: 'Touchless soap dispenser for hygienic hand washing.', trending: true, bestSeller: false },
    { id: 'he004', name: 'Digital Kitchen Scale', price: 300.00, image: 'images/he004.jpeg', category: 'Home Essentials', description: 'Accurate digital scale for precise measurements in cooking and baking.', trending: false, bestSeller: false },
    { id: 'he005', name: 'Reusable Silicone Food Bags (Set of 4)', price: 29.99, image: 'images/he005.jpeg', category: 'Home Essentials', description: 'Eco-friendly and versatile bags for food storage and meal prep.', trending: false, bestSeller: true },
    { id: 'he006', name: 'Mini Desk Humidifier', price: 200.00, image: 'images/he006.jpg', category: 'Home Essentials', description: 'Compact humidifier for personal use, perfect for office or bedroom.', trending: true, bestSeller: false },
    { id: 'he007', name: 'Facial brush', price: 35.00, image: 'images/he007.jpeg', category: 'Home Essentials', description: 'Deep scrub face wash', trending: false, bestSeller: false },
    { id: 'he008', name: 'Magnetic Knife Holder', price: 189.75, image: 'images/he008.jpeg', category: 'Home Essentials', description: 'Space-saving and stylish way to store your kitchen knives safely.', trending: false, bestSeller: false },
    { id: 'he010', name: 'Aromatherapy Diffuser', price: 399.99, image: 'images/he010.jpeg', category: 'Home Essentials', description: 'Create a relaxing ambiance with essential oils and soft LED lighting.', trending: true, bestSeller: true },

    // Category: Personal Care & Wellness
    { id: 'pc001', name: 'Electric Toothbrush', price: 100.00, image: 'images/pc001.jpg', category: 'Personal Care & Wellness', description: 'Advanced electric toothbrush for superior plaque removal.', trending: false, bestSeller: true },
    { id: 'pc002', name: 'Cleaning Brush', price: 60.00, image: 'images/pc002.jpg', category: 'Personal Care & Wellness', description: 'Deep cleansing brush for a radiant and healthy complexion.', trending: true, bestSeller: false },
    { id: 'pc003', name: 'Travel Size Hand Sanitizer', price: 40.00, image: 'images/pc003.jpg', category: 'Personal Care & Wellness', description: 'Convenient pocket-sized hand sanitizers for on-the-go cleanliness.', trending: false, bestSeller: false },
    { id: 'pc004', name: 'Portable Mini Fan', price: 99.99, image: 'images/pc004.jpg', category: 'Personal Care & Wellness', description: 'Keep cool anywhere with this compact and powerful mini fan.', trending: true, bestSeller: false },
    { id: 'pc005', name: 'Jade Roller & Gua Sha Set', price: 150.00, image: 'images/pc005.jpg', category: 'Personal Care & Wellness', description: 'Promote circulation and reduce puffiness with this natural skincare tool set.', trending: false, bestSeller: false },
    { id: 'pc006', name: 'Water Bottle', price: 120.00, image: 'images/pc006.jpg', category: 'Personal Care & Wellness', description: 'Tracks your hydration and reminds you to drink water throughout the day.', trending: true, bestSeller: true },
    { id: 'pc007', name: 'Portable Speaker', price: 250.00, image: 'images/pc007.jpg', category: 'Personal Care & Wellness', description: 'Enjoy peaceful sleep and listen to music with this comfortable sleep mask.', trending: false, bestSeller: false },
    { id: 'pc008', name: 'Compact Hair Dryer', price: 455.00, image: 'images/pc008.jpg', category: 'Personal Care & Wellness', description: 'Lightweight and foldable hair dryer, perfect for travel.', trending: false, bestSeller: false },
    { id: 'pc009', name: 'UV Sterilizer Box', price: 990.99, image: 'images/pc009.jpg', category: 'Personal Care & Wellness', description: 'Sanitize your phone, keys, and small items with UV-C light.', trending: true, bestSeller: false },
    { id: 'pc010', name: 'Therapeutic Neck Massager', price: 285.00, image: 'images/pc010.jpg', category: 'Personal Care & Wellness', description: 'Relieve neck and shoulder tension with this portable massager.', trending: false, bestSeller: true },

    // Category: Tech & Gadgets
    { id: 'tg001', name: 'Wireless Charging Pad', price: 199.99, image: 'images/tg001.jpg', category: 'Tech & Gadgets', description: 'Fast and convenient wireless charging for compatible devices.', trending: true, bestSeller: true },
    { id: 'tg003', name: 'USB-C Multi-port Adapter', price: 150.00, image: 'images/tg003.jpg', category: 'Tech & Gadgets', description: 'Expand your laptop\'s connectivity with HDMI, USB, and charging ports.', trending: true, bestSeller: false },
    { id: 'tg004', name: 'Seagate Expansion 500 GB External SSD', price: 1999.90, image: 'images/tg004.jpg', category: 'Tech & Gadgets', description: 'High-speed external solid-state drive for quick data transfer.', trending: false, bestSeller: false },
    { id: 'tg005', name: 'Smart Pen for Digital Notes', price: 2700.00, image: 'images/tg005.jpg', category: 'Tech & Gadgets', description: 'Digitize your handwritten notes and drawings instantly.', trending: true, bestSeller: false },
    { id: 'tg006', name: 'Foldable Bluetooth Keyboard', price: 45.00, image: 'images/tg006.jpg', category: 'Tech & Gadgets', description: 'Ultra-portable keyboard for typing on the go with your tablet or phone.', trending: false, bestSeller: false },
    { id: 'tg007', name: 'Webcam Cover (3-pack)', price: 8.00, image: 'images/tg007.jpg', category: 'Tech & Gadgets', description: 'Ensure your privacy with these simple and effective webcam covers.', trending: false, bestSeller: false },
    { id: 'tg008', name: 'Cable Organizer Clips (10-pack)', price: 10.00, image: 'images/tg008.jpg', category: 'Tech & Gadgets', description: 'Keep your cables neat and tidy with these adhesive clips.', trending: false, bestSeller: false },
    { id: 'tg009', name: 'Stylus Pen for Touchscreens', price: 14.99, image: 'images/tg009.jpg', category: 'Tech & Gadgets', description: 'Precision stylus for drawing, writing, and navigating on touch devices.', trending: false, bestSeller: false },
    { id: 'tg010', name: 'USB LED Strip Lights (5m)', price: 25.00, image: 'images/tg010.jpg', category: 'Tech & Gadgets', description: 'Add ambient lighting to your desk, TV, or shelves with easy USB power.', trending: true, bestSeller: false },

    // Category: Kitchen & Dining
    { id: 'kd001', name: 'Reusable Coffee Cup', price: 18.00, image: 'images/kd001.jpg', category: 'Kitchen & Dining', description: 'Eco-friendly and stylish reusable cup for your daily coffee.', trending: false, bestSeller: false },
    { id: 'kd002', name: 'Silicone Baking Mat (2-pack)', price: 16.50, image: 'images/kd002.jpg', category: 'Kitchen & Dining', description: 'Non-stick and reusable mats for healthier baking and easy cleanup.', trending: false, bestSeller: false },
    { id: 'kd004', name: 'Portable Blender', price: 35.00, image: 'images/kd004.jpg', category: 'Kitchen & Dining', description: 'Make fresh smoothies and shakes on the go with this compact blender.', trending: false, bestSeller: true },
    { id: 'kd005', name: 'Herb Scissors with 5 Blades', price: 14.00, image: 'images/kd005.jpg', category: 'Kitchen & Dining', description: 'Quickly chop herbs with multiple blades for efficient meal prep.', trending: false, bestSeller: false },
    { id: 'kd007', name: 'Avocado Slicer Tool', price: 7.50, image: 'images/kd007.jpg', category: 'Kitchen & Dining', description: 'All-in-one tool for splitting, pitting, and slicing avocados.', trending: false, bestSeller: false },
    { id: 'kd008', name: 'Reusable Produce Bags (Mesh, Set of 6)', price: 15.00, image: 'images/kd008.jpg', category: 'Kitchen & Dining', description: 'Lightweight and breathable bags for grocery shopping and storage.', trending: false, bestSeller: false },
    { id: 'kd009', name: 'Ice Cube Trays with Lids (2-pack)', price: 11.00, image: 'images/kd009.jpg', category: 'Kitchen & Dining', description: 'Easy-release ice trays with lids to prevent spills and odors.', trending: false, bestSeller: false },
    { id: 'kd010', name: 'Lemon Squeezer', price: 19.00, image: 'images/kd010.jpg', category: 'Kitchen & Dining', description: 'Durable and efficient tool for extracting juice from lemons and limes.', trending: false, bestSeller: false },

    // Category: Office & Stationery
    { id: 'os001', name: 'Ergonomic Mouse Pad with Wrist Rest', price: 12.50, image: 'images/os001.jpg', category: 'Office & Stationery', description: 'Comfortable support for your wrist during long hours at the computer.', trending: false, bestSeller: false },
    { id: 'os002', name: 'Desk Organizer with Phone Stand', price: 20.00, image: 'images/os002.jpg', category: 'Office & Stationery', description: 'Keep your desk tidy with multiple compartments and a convenient phone holder.', trending: true, bestSeller: false },
    { id: 'os003', name: 'Reusable Smart Notebook', price: 30.00, image: 'images/os003.jpg', category: 'Office & Stationery', description: 'Write, scan, and erase for endless reuse with cloud integration.', trending: false, bestSeller: false },
    { id: 'os004', name: 'Portable Document Scanner', price: 120.00, image: 'images/os004.jpg', category: 'Office & Stationery', description: 'Quickly digitize documents on the go with this compact scanner.', trending: false, bestSeller: false },
];

// Store settings used until you save your own in admin.html
const defaultSettings = {
    heroTitle: 'Your Daily Essentials, Swiftly Delivered.',
    heroSubtitle: 'Discover convenience at your fingertips.',
    heroImage: 'images/banner2.jpg',
    contactEmail: 'support@swiflyfare.com',
    contactPhone: '084 123 4567',
    address: '123 Shopping Street\nJohannesburg, 2000\nSouth Africa',
    shippingFee: 69.99,
    freeShippingFrom: 450,
    taxRate: 8, // percent added at the cart; 0 hides the tax line
};
