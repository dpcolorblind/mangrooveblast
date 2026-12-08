// Site-wide details. Change these first.
export const site = {
  name: 'Ian Mangubat',
  email: 'mangrooveblast@gmail.com',
  description:
    'Ian Mangubat, web designer. 10+ years shipping work, making things move with Lottie, and figuring out how to use AI without making slop.',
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
  overview: string;
  whatIDid: string;
  /** Text under the hero image. */
  intro: string;
};

// PLACEHOLDER COPY: every overview, "What I did" and intro below is a stand-in.
// Replace it with the real story for each project before launch.
const placeholder = (name: string) => ({
  overview: `Placeholder: one or two sentences on what ${name} is and who it's for.`,
  whatIDid: `Placeholder: what you designed or built for ${name}, and who you worked with.`,
  intro: `Placeholder: a short line introducing the work shown below.`,
});

// Order = order in the strip (matches the Figma "Strips" frame).
export const projects: Project[] = [
  { slug: 'shipguy', title: 'Shipguy', image: '/projects/shipguy.png', color: '#213845', ...placeholder('Shipguy') },
  { slug: 'house-of-plant-lovers', title: 'House of Plant Lovers', image: '/projects/house-of-plant-lovers.png', color: '#fffcf5', ...placeholder('House of Plant Lovers') },
  { slug: 'bruce-superfood', title: 'Bruce Superfood', image: '/projects/bruce-superfood.png', color: '#cbdb2a', ...placeholder('Bruce Superfood') },
  { slug: 'moxie', title: 'Moxie', image: '/projects/moxie.png', color: '#ffffff', ...placeholder('Moxie') },
  { slug: 'legite', title: 'Legite', image: '/projects/legite.png', color: '#240562', ...placeholder('Legite') },
  { slug: 'turnbull-built', title: 'Turnbull Built', image: '/projects/turnbull-built.png', color: '#c87532', ...placeholder('Turnbull Built') },
  { slug: 'william', title: 'William', image: '/projects/william.png', color: '#1a4c8a', ...placeholder('William') },
  { slug: 'westerdal', title: 'Westerdal', image: '/projects/westerdal.png', color: '#e34046', ...placeholder('Westerdal') },
  { slug: 'riseball', title: 'Riseball', image: '/projects/riseball.png', color: '#cc3727', ...placeholder('Riseball') },
];
