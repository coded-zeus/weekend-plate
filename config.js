// ─────────────────────────────────────────────────────────────
//  Everything your friend needs to change lives in this file.
// ─────────────────────────────────────────────────────────────
window.SHOP = {
  brand: "Weekend Plate",               // business name (shown in nav, footer, receipts)

  // Photo for the round plate at the top of the page, e.g. "images/hero.jpg".
  // Leave empty to use the dish photos from the menu (it rotates through them).
  heroImage: "",

  // The menu. Add a new dish by copying a block and changing it.
  // Set available: false to show a dish as "sold out" without deleting it.
  menu: [
    {
      id: "jollof-spag-turkey",
      name: "Jollof Stir-Fry Spaghetti & Turkey",
      desc: "Stir-fry spaghetti in jollof sauce, served with fried turkey.",
      price: 4500,
      image: "images/spaghetti-plate.jpg",  // photo of the dish
      emoji: "🍝",                           // shown if there is no photo
      tags: [],
      available: true,
    },
  ],

  currency: "NGN",                      // Paystack currency code
  symbol: "₦",
  deliveryFee: 1500,                    // flat delivery fee per order
  pickupAvailable: true,
  pickupNote: "Pickup address is sent to you after payment.",

  // Bulk discounts: order at least `min` plates in total, get `off` % off the food.
  // Set to [] for no discounts.
  bulkTiers: [
    { min: 5, off: 5 },
    { min: 10, off: 10 },
  ],
  maxQty: 200,                          // max plates of one dish per order

  // Orders close every week on this day/time, then go out that weekend.
  // day: 0 = Sunday … 5 = Friday, 6 = Saturday. hour is 24h.
  cutoff: { day: 5, hour: 18 },

  // Paystack PUBLIC key (starts with pk_test_ or pk_live_). Never put the secret key here.
  // While this still contains "xxxx" the site runs in demo mode (no real payment).
  paystackPublicKey: "pk_test_xxxxxxxxxxxxxxxxxxxxxxxx",

  // WhatsApp number in international format, digits only (e.g. 2348012345678).
  whatsapp: "2340000000000",
  instagram: "",                        // e.g. "weekendplate" — leave empty to hide
};
