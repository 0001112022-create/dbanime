import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, switchMap, of, catchError } from 'rxjs';
import { AnimeFullDetail, AnimeSummary, PageInfo } from '../models/anime.model';

export interface CatalogoResponse {
  pageInfo: PageInfo;
  media: AnimeSummary[];
}

@Injectable({
  providedIn: 'root'
})
export class AnilistService {
  private http = inject(HttpClient);
  private readonly API_URL = 'https://graphql.anilist.co';
  private translationCache = new Map<number, string>();

  // Dicionários de tradução instantânea para PT-BR
  readonly GENRE_MAP: Record<string, string> = {
    'Action': 'Ação',
    'Adventure': 'Aventura',
    'Comedy': 'Comédia',
    'Drama': 'Drama',
    'Ecchi': 'Ecchi',
    'Fantasy': 'Fantasia',
    'Horror': 'Terror',
    'Mahou Shoujo': 'Garotas Mágicas',
    'Mecha': 'Mecha',
    'Music': 'Música',
    'Mystery': 'Mistério',
    'Psychological': 'Psicológico',
    'Romance': 'Romance',
    'Sci-Fi': 'Ficção Científica',
    'Slice of Life': 'Cotidiano',
    'Sports': 'Esportes',
    'Supernatural': 'Sobrenatural',
    'Thriller': 'Suspense'
  };

  private readonly FORMAT_MAP: Record<string, string> = {
    'TV': 'Série de TV',
    'TV_SHORT': 'Curta de TV',
    'MOVIE': 'Filme',
    'SPECIAL': 'Especial',
    'OVA': 'OVA',
    'ONA': 'ONA',
    'MUSIC': 'Clipe Musical'
  };

  private readonly STATUS_MAP: Record<string, string> = {
    'FINISHED': 'Finalizado',
    'RELEASING': 'Em Lançamento',
    'NOT_YET_RELEASED': 'Em Breve',
    'CANCELLED': 'Cancelado',
    'HIATUS': 'Em Hiato'
  };

  private readonly ROLE_MAP: Record<string, string> = {
    'MAIN': 'Principal',
    'SUPPORTING': 'Secundário',
    'BACKGROUND': 'Figurante'
  };

  private mapAnimeSummary(raw: any): AnimeSummary {
    return {
      ...raw,
      formatPt: this.FORMAT_MAP[raw.format] || raw.format,
      statusPt: this.STATUS_MAP[raw.status] || raw.status,
      genresPt: (raw.genres || []).map((g: string) => this.GENRE_MAP[g] || g)
    };
  }

  getCatalogoAnimes(params: {
    page: number;
    perPage?: number;
    search?: string;
    genre?: string;
    sort?: string;
  }): Observable<CatalogoResponse> {
    const query = `
      query ($page: Int, $perPage: Int, $search: String, $genre: String, $sort: [MediaSort]) {
        Page(page: $page, perPage: $perPage) {
          pageInfo {
            total
            currentPage
            lastPage
            hasNextPage
          }
          media(type: ANIME, search: $search, genre: $genre, sort: $sort, isAdult: false) {
            id
            title { romaji english }
            coverImage { large extraLarge color }
            bannerImage
            averageScore
            episodes
            seasonYear
            format
            status
            genres
          }
        }
      }
    `;

    const variables: Record<string, unknown> = {
      page: params.page,
      perPage: params.perPage || 20,
      sort: [params.sort || 'POPULARITY_DESC']
    };

    if (params.search?.trim()) variables['search'] = params.search.trim();
    if (params.genre && params.genre !== 'TODOS') variables['genre'] = params.genre;

    return this.http.post<any>(this.API_URL, { query, variables }).pipe(
      map((res) => ({
        pageInfo: res.data.Page.pageInfo,
        media: (res.data.Page.media || []).map((m: any) => this.mapAnimeSummary(m))
      }))
    );
  }

  getAnimePorId(id: number): Observable<AnimeFullDetail> {
    const query = `
      query ($id: Int) {
        Media(id: $id, type: ANIME) {
          id
          title { romaji english }
          coverImage { large extraLarge color }
          bannerImage
          description(asHtml: false)
          averageScore
          episodes
          seasonYear
          format
          status
          genres
          studios(isMain: true) {
            nodes { name }
          }
          trailer { id site }
          characters(sort: [ROLE, FAVOURITES_DESC], perPage: 12) {
            edges {
              role
              node {
                id
                name { full native }
                image { large }
              }
              voiceActors(language: JAPANESE) {
                id
                name { full }
                image { large }
              }
            }
          }
          recommendations(sort: RATING_DESC, perPage: 6) {
            nodes {
              mediaRecommendation {
                id
                title { romaji english }
                coverImage { large extraLarge color }
                averageScore
                episodes
                seasonYear
                format
                status
                genres
              }
            }
          }
        }
      }
    `;

    return this.http.post<any>(this.API_URL, { query, variables: { id } }).pipe(
      switchMap((res) => {
        const media = res.data.Media;
        const cleanDesc = (media.description || 'Sinopse indisponível para este título.')
          .replace(/<[^>]*>/g, '')
          .trim();

        const baseDetail: AnimeFullDetail = {
          ...this.mapAnimeSummary(media),
          description: cleanDesc,
          descriptionPt: cleanDesc,
          studios: media.studios,
          trailer: media.trailer,
          characters: {
            edges: (media.characters?.edges || []).map((edge: any) => ({
              ...edge,
              rolePt: this.ROLE_MAP[edge.role] || edge.role
            }))
          },
          recommendations: {
            nodes: (media.recommendations?.nodes || []).map((n: any) => ({
              mediaRecommendation: n.mediaRecommendation
                ? this.mapAnimeSummary(n.mediaRecommendation)
                : null
            }))
          }
        };

        // Retorna do cache se já traduziu antes
        if (this.translationCache.has(id)) {
          baseDetail.descriptionPt = this.translationCache.get(id)!;
          return of(baseDetail);
        }

        // Traduz a sinopse automaticamente para PT-BR
        return this.translateToPtBr(cleanDesc).pipe(
          map((translated) => {
            this.translationCache.set(id, translated);
            baseDetail.descriptionPt = translated;
            return baseDetail;
          })
        );
      })
    );
  }

  private translateToPtBr(text: string): Observable<string> {
    if (!text || text === 'Sinopse indisponível para este título.') {
      return of(text);
    }

    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=pt&dt=t&q=${encodeURIComponent(text)}`;

    return this.http.get<any>(url).pipe(
      map((res) => {
        if (Array.isArray(res?.[0])) {
          return res[0].map((chunk: any) => chunk[0]).join('');
        }
        return text;
      }),
      catchError(() => of(text)) // Mantém o texto original caso a tradução falhe
    );
  }
}