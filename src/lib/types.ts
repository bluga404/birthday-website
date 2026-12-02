export type Role = 'recipient' | 'owner';
export type WishStatus = 'pending' | 'approved' | 'rejected';

export type SiteStatus = {
  serverNow: string;
  revealAt: string;
  wishesCloseAt: string;
  revealed: boolean;
  wishesOpen: boolean;
};

export type Photo = {
  id: string;
  placement: 'opening' | 'monthly';
  month: number | null;
  order: number;
  caption: string | null;
  altText: string;
  available?: boolean;
};

export type Wish = {
  id: string;
  displayName: string;
  message: string;
  submittedAt: string;
  status?: WishStatus;
};

export type Letter = {
  title: string;
  body: string;
  signoff?: string;
};

export type VerseQuote = {
  reference: string;
  text: string;
};

export type Experience = {
  heroTitle: string;
  openingNote: string;
  photos: Photo[];
  letters: Letter[];
  verse: VerseQuote | null;
  wishes: Wish[];
};

export type Feedback = {
  websiteThoughts: string;
  nextYearHopes: string;
  dreamOrGiftWish: string;
  updatedAt?: string;
};

export type Auth = {
  role: Role;
  token: string;
  expiresAt: string;
};
