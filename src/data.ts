export type Stats = {
  imagesProcessed: number;
  photosCleansed: number;
  keptSafe: number;
  keepsakes: number;
  cleanupsCompleted: number;
  updatedAt: string;
  source?: 'ga4' | 'manual';
};

export type Testimonial = {
  name: string;
  city: string;
  quote: string;
  result: string;
};

export const links = {
  android: 'https://shuddhi.sidtri.dev/shuddhi/shuddhi-1.0.0.apk',
  website: 'https://sidtri.dev',
  linkedin: 'https://www.linkedin.com/in/siddhartha-dantuluri/',
  email: 'hello@sidtri.dev',
};

export const fallbackStats: Stats = {
  imagesProcessed: 0,
  photosCleansed: 0,
  keptSafe: 0,
  keepsakes: 0,
  cleanupsCompleted: 0,
  updatedAt: '',
  source: 'manual',
};

export const fallbackTestimonials: Testimonial[] = [
  {
    name: 'Ananya R.',
    city: 'Hyderabad',
    quote:
      'I finally cleaned my 3-year-old camera roll in one evening. It found the blurry duplicates I never noticed, and the Let go tab gave me time to reconsider before deleting.',
    result: 'Freed 4.2 GB',
  },
  {
    name: 'Rohit K.',
    city: 'Pune',
    quote:
      'What sold me is that nothing gets uploaded. Shuddhi sorted my screenshots, documents and memes completely offline, and my phone feels lighter.',
    result: '1,900 photos sorted',
  },
  {
    name: 'Meera S.',
    city: 'Bengaluru',
    quote:
      'The keepsake albums are lovely. I saved my Goa trip in seconds and let go of the 300 near-identical shots around it.',
    result: 'Saved 6 keepsakes',
  },
];
