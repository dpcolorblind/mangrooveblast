// Site-wide details. Change these first.
export const site = {
  name: 'Ian Mangubat',
  email: 'mangrooveblast@gmail.com',
  // Homepage <title> and meta description (search results). Project pages set their own below.
  title: 'Ian Mangubat | Web Designer, Webflow & AI',
  description:
    'Ian Mangubat is a web and graphic designer with 10+ years of experience, building sites with Webflow and AI for clients worldwide.',
  // Link preview image for the homepage (project pages use their own card image).
  shareImage: '/og-image.jpg',
  shareImageAlt: 'Mangrooveblast, the portfolio of Ian Mangubat, web and graphic designer',
  // Profiles listed in search engines' structured data (sameAs). Add your LinkedIn, Dribbble etc.
  profiles: [] as string[],
  // The two photos that appear when someone hovers "Ian". Replace the files in /public/photos.
  photos: [
    { src: '/photos/ian-1.png', alt: 'Ian on a forest trail' },
    { src: '/photos/ian-2.png', alt: 'Ian standing on a dirt road' },
  ],
};

export type Project = {
  slug: string;
  title: string;
  /** Card image in /public/projects. Export each card from Figma (PNG @2x) with this file name. */
  image: string;
  /** Card background, shown while the image loads. */
  color: string;
  /** The project page's Overview: 2-3 sentences about the project. */
  overview: string;
  /** Optional line under the hero image. Leave empty to hide it. */
  intro: string;
  /** SEO: the page's <title> (under 60 characters). */
  metaTitle: string;
  /** SEO: the search-result description (under 155 characters). */
  metaDescription: string;
  /** Alt text for the hero image on the project page. */
  alt: string;
  /** No case study yet: the page shows "Still cooking", and is kept out of Google
      (noindex, left out of the sitemap). Delete this line once the page has content. */
  cooking?: boolean;
};

// Overviews written from the Figma file "Ian Mangubat - Portfolio Samples - Webflow Dev"
// (copy also kept in the Portfolio project as claude/case-studies.md).
// Order = order in the strip (matches the Figma "Strips" frame).
export const projects: Project[] = [
  {
    slug: 'shipguy',
    metaTitle: 'Shipguy Marketplace Homepage Design | Ian Mangubat',
    metaDescription: 'Homepage for Shipguy, a marketplace where carriers bid to ship cars, boats, freight and home moves. Web design by Ian Mangubat, Webflow developer.',
    alt: 'Shipguy homepage design for a shipping marketplace, with listing form and carrier load board', title: 'Shipguy', image: '/projects/shipguy.png', color: '#213845', intro: '',
    overview: 'Shipguy is a marketplace for shipping big things: cars, boats, heavy equipment, freight and household moves. Carriers with spare truck space bid on each listing, and the customer picks the provider and the price. The homepage covers both sides, from listing an item to the load board, shipment alerts and mobile app carriers use to find work.',
  },
  {
    slug: 'house-of-plant-lovers',
    cooking: true,
    metaTitle: 'House of Plant Lovers Magazine Website | Ian Mangubat',
    metaDescription: 'Homepage and article design for House of Plant Lovers, a plant care magazine with guides and DIY. Web design by Ian Mangubat, Webflow developer.',
    alt: 'House of Plant Lovers homepage with a featured plant story and weekly top-ten list', title: 'House of Plant Lovers', image: '/projects/house-of-plant-lovers.png', color: '#fffcf5', intro: '',
    overview: 'A plant magazine with six sections, from The Basics and Guides to DIY and Products We Love, plus a care app hosted by Plant Mom Vera. The homepage leads with a featured story and a weekly top-ten list. Each article opens with a table of contents, so a reader can jump straight to watering, placement or the FAQ.',
  },
  {
    slug: 'bruce-superfood',
    metaTitle: 'Bruce Superfood Online Snack Store | Ian Mangubat',
    metaDescription: 'Online store for Bruce Super Convenience, a Canberra shop selling imported snacks across Australia. Web design by Ian Mangubat, Webflow developer.',
    alt: 'Bruce Superfood online store homepage with imported snacks sorted by country', title: 'Bruce Superfood', image: '/projects/bruce-superfood.png', color: '#cbdb2a', intro: '',
    overview: "Bruce Super Convenience sells imported snacks you can't easily buy in Australia, from Kinder Cards to Reese's Puffs, out of a shop in Bruce, Canberra. The online store is for customers outside Canberra. You can browse by country, see the latest arrivals and get free shipping on orders over $99.",
  },
  {
    slug: 'moxie',
    cooking: true,
    metaTitle: 'Moxie Super Foods Shop Homepage | Ian Mangubat',
    metaDescription: 'Ecommerce homepage for Moxie Super Foods, which sells mushroom coffee, elixirs and collagen. Web design by Ian Mangubat, Webflow developer.',
    alt: 'Moxie homepage featuring organic mushroom coffee and the product range with prices', title: 'Moxie', image: '/projects/moxie.png', color: '#ffffff', intro: '',
    overview: 'Moxie Super Foods sells mushroom coffee, elixirs, Black Lemon+aid and collagen. The homepage is a short path to the cart: the organic coffee first, then the range with prices and star ratings, customer reviews, and 10% off for joining the mailing list.',
  },
  {
    slug: 'legite',
    metaTitle: 'Legite Crypto Tax Landing Page | Ian Mangubat',
    metaDescription: 'Landing page for Legite, which pairs crypto investors with tax professionals who specialise in crypto. Web design by Ian Mangubat, Webflow developer.',
    alt: 'Legite homepage explaining three steps to a personal crypto tax plan', title: 'Legite', image: '/projects/legite.png', color: '#240562', intro: '',
    overview: "Every crypto trade can be a taxable event, which is easy to miss when you're filing alone. Legite pairs crypto investors with tax professionals who specialise in it. The page explains the problem, sets out three steps (sign up, a free 30-minute call, a personal tax plan) and ends by asking visitors to book that call.",
  },
  {
    slug: 'turnbull-built',
    metaTitle: 'Turnbull Built Custom Homes Website | Ian Mangubat',
    metaDescription: 'Homepage for Turnbull Built, an HIA award-winning custom home builder in South Australia. Web design by Ian Mangubat, Webflow developer.',
    alt: 'Turnbull Built homepage opening on a finished custom home', title: 'Turnbull Built', image: '/projects/turnbull-built.png', color: '#c87532', intro: '',
    overview: 'Adam Turnbull has built custom homes in South Australia for over 30 years, and his company has won HIA awards for renovations, custom homes and townhouse developments. The homepage opens on finished homes, lists the awards, explains the design and build process, and ends with a call-back form.',
  },
  {
    slug: 'william',
    cooking: true,
    metaTitle: 'William Bill-Paying App UI Design | Ian Mangubat',
    metaDescription: 'App and website for William, which gathers household bills, sends reminders and lets you split payments. UI design by Ian Mangubat, Webflow developer.',
    alt: 'William app screens showing a household bill list and payment options', title: 'William', image: '/projects/william.png', color: '#1a4c8a', intro: '',
    overview: "William collects your household bills in one app and reminds you before each is due. Each bill can be paid now, scheduled, split into four weekly payments or shared with housemates. The project covers the app's main flow, from PIN login to payment receipt, and the website that explains it.",
  },
  {
    slug: 'westerdal',
    cooking: true,
    metaTitle: 'Westerdal Wallpaper App UI Design | Ian Mangubat',
    metaDescription: 'Mobile app design for Westerdal, which turns photos from Instagram accounts into rotating phone wallpapers. UI design by Ian Mangubat, Webflow developer.',
    alt: 'Westerdal app screens for picking Instagram photos and building wallpaper playlists', title: 'Westerdal', image: '/projects/westerdal.png', color: '#e34046', intro: '',
    overview: "Westerdal sets photos from Instagram accounts as your phone wallpaper and rotates through them. You pick images from an account's grid, group them into playlists, star the ones that should play and drag to reorder them.",
  },
  {
    slug: 'riseball',
    metaTitle: 'Riseball Poster and Menu Design | Ian Mangubat',
    metaDescription: 'Posters and a menu board for Riseball, a rice bowl eatery with Budget, Loaded and Supreme bowls. Graphic design by Ian Mangubat, Webflow developer.',
    alt: 'Riseball rice bowl posters and menu board', title: 'Riseball', image: '/projects/riseball.png', color: '#cc3727', intro: '',
    overview: 'Riseball is a small eatery serving rice bowls in three sizes, Budget, Loaded and Supreme, each with chicken, pork or beef. The job was print: a poster for each bowl and a menu board, with prices, the free extra-spicy option and GrabFood ordering.',
  },
];
