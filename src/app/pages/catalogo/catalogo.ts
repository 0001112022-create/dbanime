import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AnilistService } from '../../services/anilist';
import { AnimeSummary, PageInfo } from '../../models/anime.model';
import { AnimeCard } from '../../components/anime-card/anime-card';

@Component({
  selector: 'app-catalogo',
  standalone: true,
  imports: [CommonModule, FormsModule, AnimeCard],
  templateUrl: './catalogo.html',
  styleUrl: './catalogo.css'
})
export class Catalogo implements OnInit {
  private anilist = inject(AnilistService);

  listaAnimes = signal<AnimeSummary[]>([]);
  pageInfo = signal<PageInfo | null>(null);
  carregando = signal<boolean>(true);
  erro = signal<string | null>(null);

  busca = signal<string>('');
  generoSelecionado = signal<string>('TODOS');
  ordenacaoSelecionada = signal<string>('POPULARITY_DESC');
  paginaAtual = signal<number>(1);

  // Valor enviado para a API (inglês) e rótulo exibido ao usuário (PT-BR)
  readonly generos = [
    { label: 'Todos os Gêneros', value: 'TODOS' },
    { label: 'Ação', value: 'Action' },
    { label: 'Aventura', value: 'Adventure' },
    { label: 'Comédia', value: 'Comedy' },
    { label: 'Drama', value: 'Drama' },
    { label: 'Fantasia', value: 'Fantasy' },
    { label: 'Terror', value: 'Horror' },
    { label: 'Mistério', value: 'Mystery' },
    { label: 'Psicológico', value: 'Psychological' },
    { label: 'Romance', value: 'Romance' },
    { label: 'Ficção Científica', value: 'Sci-Fi' },
    { label: 'Cotidiano (Slice of Life)', value: 'Slice of Life' },
    { label: 'Esportes', value: 'Sports' },
    { label: 'Sobrenatural', value: 'Supernatural' },
    { label: 'Suspense', value: 'Thriller' }
  ];

  readonly opcoesOrdenacao = [
    { label: 'Mais Populares', value: 'POPULARITY_DESC' },
    { label: 'Melhores Avaliados', value: 'SCORE_DESC' },
    { label: 'Em Alta Agora', value: 'TRENDING_DESC' },
    { label: 'Lançamentos Recentes', value: 'START_DATE_DESC' }
  ];

  ngOnInit(): void {
    this.buscarDados();
  }

  buscarDados(): void {
    this.carregando.set(true);
    this.erro.set(null);

    this.anilist
      .getCatalogoAnimes({
        page: this.paginaAtual(),
        search: this.busca(),
        genre: this.generoSelecionado(),
        sort: this.ordenacaoSelecionada()
      })
      .subscribe({
        next: (res) => {
          this.listaAnimes.set(res.media);
          this.pageInfo.set(res.pageInfo);
          this.carregando.set(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        error: () => {
          this.erro.set('Não foi possível carregar o catálogo de animes. Tente novamente.');
          this.carregando.set(false);
        }
      });
  }

  aplicarFiltros(): void {
    this.paginaAtual.set(1);
    this.buscarDados();
  }

  mudarPagina(delta: number): void {
    const proxima = this.paginaAtual() + delta;
    if (proxima < 1) return;
    this.paginaAtual.set(proxima);
    this.buscarDados();
  }
}