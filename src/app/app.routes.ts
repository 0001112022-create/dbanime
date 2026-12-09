import { Routes } from '@angular/router';
import { Catalogo } from './pages/catalogo/catalogo';
import { AnimeDetalhe } from './pages/anime-detalhe/anime-detalhe';

export const routes: Routes = [
  { path: '', component: Catalogo },
  { path: 'anime/:id', component: AnimeDetalhe },
  { path: '**', redirectTo: '' }
];