import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AnimeSummary } from '../../models/anime.model';

@Component({
  selector: 'app-anime-card',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './anime-card.html',
  styleUrl: './anime-card.css'
})
export class AnimeCard {
  anime = input.required<AnimeSummary>();
}