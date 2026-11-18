import {
  Component,
  OnInit,
  AfterViewInit,
  OnDestroy,
  ElementRef,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { AdminService } from '../../../core/services/admin.service';
import {
  PostsByUserStat,
  CommentsByDateStat,
  CommentsByPostStat,
} from '../../../core/models/stats.model';
import { StickyNoteTiltDirective } from '../../../shared/directives/sticky-note-tilt.directive';

Chart.register(...registerables);

@Component({
  selector: 'app-admin-stats',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, StickyNoteTiltDirective],
  templateUrl: './admin-stats.component.html',
  styleUrls: ['./admin-stats.component.css'],
})
export class AdminStatsComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly adminService = inject(AdminService);

  @ViewChild('postsByUserCanvas')
  postsByUserCanvas!: ElementRef<HTMLCanvasElement>;

  @ViewChild('commentsByDateCanvas')
  commentsByDateCanvas!: ElementRef<HTMLCanvasElement>;

  @ViewChild('commentsByPostCanvas')
  commentsByPostCanvas!: ElementRef<HTMLCanvasElement>;

  private postsChart?: Chart;
  private commentsDateChart?: Chart;
  private commentsPostChart?: Chart;

  // Filtros de fecha (por defecto: últimos 30 días)
  readonly startDate = signal<string>('');
  readonly endDate = signal<string>('');
  readonly isLoading = signal<boolean>(false);

  // Paleta pastel oficial de PostIt
  private readonly pastelColors = [
    '#ffdce5', // Rosa
    '#fff8b5', // Amarillo
    '#daf0fc', // Celeste
    '#dcf7db', // Verde
    '#ffe8d2', // Naranja
    '#eedefc', // Violeta
  ];

  private readonly pastelBorders = [
    '#f6c4d0',
    '#f2e796',
    '#bfe1f4',
    '#bcebc3',
    '#fed3b0',
    '#dfc8f4',
  ];

  ngOnInit(): void {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 30);

    this.startDate.set(start.toISOString().split('T')[0]);
    this.endDate.set(end.toISOString().split('T')[0]);
  }

  ngAfterViewInit(): void {
    this.fetchAndRenderStats();
  }

  ngOnDestroy(): void {
    this.destroyCharts();
  }

  onFilterChange(): void {
    this.fetchAndRenderStats();
  }

  resetFilter(): void {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 30);
    this.startDate.set(start.toISOString().split('T')[0]);
    this.endDate.set(end.toISOString().split('T')[0]);
    this.fetchAndRenderStats();
  }

  fetchAndRenderStats(): void {
    this.isLoading.set(true);
    const start = this.startDate() || undefined;
    const end = this.endDate() || undefined;

    // Ejecutar las 3 consultas en paralelo
    this.adminService.getStatsPostsByUser(start, end).subscribe({
      next: (data) => this.renderPostsByUser(data),
      error: (err) => console.error('Error stats posts by user:', err),
    });

    this.adminService.getStatsCommentsByDate(start, end).subscribe({
      next: (data) => this.renderCommentsByDate(data),
      error: (err) => console.error('Error stats comments by date:', err),
    });

    this.adminService.getStatsCommentsByPost(start, end).subscribe({
      next: (data) => {
        this.renderCommentsByPost(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Error stats comments by post:', err),
        this.isLoading.set(false);
      },
    });
  }

  private destroyCharts(): void {
    this.postsChart?.destroy();
    this.commentsDateChart?.destroy();
    this.commentsPostChart?.destroy();
  }

  // 1. Gráfico de BARRAS: Publicaciones por usuario
  private renderPostsByUser(data: PostsByUserStat[]): void {
    if (!this.postsByUserCanvas) return;
    this.postsChart?.destroy();

    const labels = data.map((d) => d.username ? `@${d.username}` : d.fullName || 'Anónimo');
    const counts = data.map((d) => d.count);

    const backgroundColors = labels.map(
      (_, i) => this.pastelColors[i % this.pastelColors.length],
    );
    const borderColors = labels.map(
      (_, i) => this.pastelBorders[i % this.pastelBorders.length],
    );

    this.postsChart = new Chart(this.postsByUserCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels: labels.length ? labels : ['Sin datos'],
        datasets: [
          {
            label: 'Notas publicadas',
            data: counts.length ? counts : [0],
            backgroundColor: backgroundColors.length ? backgroundColors : ['#fff8b5'],
            borderColor: borderColors.length ? borderColors : ['#f2e796'],
            borderWidth: 2,
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            padding: 10,
            cornerRadius: 8,
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0 },
            grid: { color: 'rgba(0, 0, 0, 0.05)' },
          },
          x: {
            grid: { display: false },
          },
        },
      },
    });
  }

  // 2. Gráfico de LÍNEAS: Comentarios en el lapso elegido
  private renderCommentsByDate(data: CommentsByDateStat[]): void {
    if (!this.commentsByDateCanvas) return;
    this.commentsDateChart?.destroy();

    const labels = data.map((d) => d.date);
    const counts = data.map((d) => d.count);

    this.commentsDateChart = new Chart(this.commentsByDateCanvas.nativeElement, {
      type: 'line',
      data: {
        labels: labels.length ? labels : ['Sin comentarios'],
        datasets: [
          {
            label: 'Comentarios realizados',
            data: counts.length ? counts : [0],
            borderColor: '#e06c75',
            backgroundColor: 'rgba(255, 220, 229, 0.5)',
            borderWidth: 3,
            fill: true,
            tension: 0.35,
            pointBackgroundColor: '#e06c75',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
            pointRadius: 5,
            pointHoverRadius: 7,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            padding: 10,
            cornerRadius: 8,
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0 },
            grid: { color: 'rgba(0, 0, 0, 0.05)' },
          },
          x: {
            grid: { display: false },
          },
        },
      },
    });
  }

  // 3. Gráfico de DONA / TORTA: Comentarios por publicación
  private renderCommentsByPost(data: CommentsByPostStat[]): void {
    if (!this.commentsByPostCanvas) return;
    this.commentsPostChart?.destroy();

    const labels = data.map((d) =>
      d.postTitle.length > 25 ? d.postTitle.slice(0, 25) + '...' : d.postTitle,
    );
    const counts = data.map((d) => d.count);

    const backgroundColors = labels.map(
      (_, i) => this.pastelColors[i % this.pastelColors.length],
    );
    const borderColors = labels.map(
      (_, i) => this.pastelBorders[i % this.pastelBorders.length],
    );

    this.commentsPostChart = new Chart(this.commentsByPostCanvas.nativeElement, {
      type: 'doughnut',
      data: {
        labels: labels.length ? labels : ['Sin comentarios'],
        datasets: [
          {
            data: counts.length ? counts : [1],
            backgroundColor: counts.length ? backgroundColors : ['#e9e3d8'],
            borderColor: counts.length ? borderColors : ['#d4ccbf'],
            borderWidth: 2,
            hoverOffset: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 14,
              padding: 12,
              font: { size: 11 },
            },
          },
          tooltip: {
            padding: 10,
            cornerRadius: 8,
          },
        },
      },
    });
  }
}
