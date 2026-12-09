import { Component, inject, input, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { AnilistService } from '../../services/anilist';
import { AnimeFullDetail } from '../../models/anime.model';
import { AnimeCard } from '../../components/anime-card/anime-card';

@Component({
  selector: 'app-anime-detalhe',
  standalone: true,
  imports: [CommonModule, RouterLink, AnimeCard],
  templateUrl: './anime-detalhe.html',
  styleUrl: './anime-detalhe.css'
})
export class AnimeDetalhe {
  private anilist = inject(AnilistService);
  private sanitizer = inject(DomSanitizer);

  id = input.required<string>();

  anime = signal<AnimeFullDetail | null>(null);
  carregando = signal<boolean>(true);
  trailerUrl = signal<SafeResourceUrl | null>(null);

  constructor() {
    effect(() => {
      const numericId = Number(this.id());
      if (!numericId) return;

      this.carregando.set(true);
      this.anilist.getAnimePorId(numericId).subscribe({
        next: (data) => {
          this.anime.set(data);
          if (data.trailer?.site === 'youtube') {
            this.trailerUrl.set(
              this.sanitizer.bypassSecurityTrustResourceUrl(
                `https://www.youtube.com/embed/${data.trailer.id}`
              )
            );
          } else {
            this.trailerUrl.set(null);
          }
          this.carregando.set(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        error: () => this.carregando.set(false)
      });
    });
  }
}