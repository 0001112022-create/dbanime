export interface PageInfo {
  total: number;
  currentPage: number;
  lastPage: number;
  hasNextPage: boolean;
}

export interface AnimeSummary {
  id: number;
  title: {
    romaji: string;
    english: string | null;
  };
  coverImage: {
    large: string;
    extraLarge: string;
    color: string | null;
  };
  bannerImage: string | null;
  averageScore: number | null;
  episodes: number | null;
  seasonYear: number | null;
  format: string;
  formatPt: string;
  status: string;
  statusPt: string;
  genres: string[];
  genresPt: string[];
}

export interface AnimeCharacter {
  role: string;
  rolePt: string;
  node: {
    id: number;
    name: { full: string; native: string };
    image: { large: string };
  };
  voiceActors: {
    id: number;
    name: { full: string };
    image: { large: string };
  }[];
}

export interface AnimeFullDetail extends AnimeSummary {
  description: string | null;
  descriptionPt: string;
  studios: {
    nodes: { name: string }[];
  };
  trailer: {
    id: string;
    site: string;
  } | null;
  characters: {
    edges: AnimeCharacter[];
  };
  recommendations: {
    nodes: {
      mediaRecommendation: AnimeSummary | null;
    }[];
  };
}