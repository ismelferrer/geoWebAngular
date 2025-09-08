import { 
  Component, 
  Input, 
  Output, 
  EventEmitter, 
  OnInit, 
  OnDestroy, 
  OnChanges, 
  SimpleChanges,
  ChangeDetectionStrategy,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSliderModule } from '@angular/material/slider';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatInputModule } from '@angular/material/input';
import { MatNativeDateModule } from '@angular/material/core';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Subject, interval, takeUntil } from 'rxjs';

import { Layer, TemporalConfig } from '../../models/layer.model';

export interface TimeRange {
  start: Date;
  end: Date;
  current: Date;
}

export interface TimeStep {
  value: number;
  unit: 'milliseconds' | 'seconds' | 'minutes' | 'hours' | 'days' | 'weeks' | 'months' | 'years';
  label: string;
}

@Component({
  selector: 'app-temporal-control',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatSliderModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatSelectModule,
    MatFormFieldModule,
    MatDatepickerModule,
    MatInputModule,
    MatNativeDateModule,
    MatCardModule,
    MatProgressBarModule
  ],
  template: `
    <mat-card class="temporal-control" *ngIf="hasTemporalLayers">
      <mat-card-header>
        <mat-card-title>
          <mat-icon>schedule</mat-icon>
          Control Temporal
        </mat-card-title>
        <mat-card-subtitle>
          {{ temporalLayers.length }} capa(s) temporal(es)
        </mat-card-subtitle>
      </mat-card-header>

      <mat-card-content>
        
        <!-- Layer Selection -->
        <div class="layer-selection" *ngIf="temporalLayers.length > 1">
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Capa temporal activa</mat-label>
            <mat-select [(ngModel)]="activeLayerId" (selectionChange)="onActiveLayerChange()">
              <mat-option value="all">Todas las capas</mat-option>
              <mat-option *ngFor="let layer of temporalLayers" [value]="layer.id">
                {{ layer.title }}
              </mat-option>
            </mat-select>
          </mat-form-field>
        </div>

        <!-- Time Range Display -->
        <div class="time-range-display" *ngIf="timeRange">
          <div class="time-info">
            <div class="time-item">
              <span class="time-label">Inicio:</span>
              <span class="time-value">{{ timeRange.start | date:'short' }}</span>
            </div>
            <div class="time-item">
              <span class="time-label">Fin:</span>
              <span class="time-value">{{ timeRange.end | date:'short' }}</span>
            </div>
            <div class="time-item current-time">
              <span class="time-label">Actual:</span>
              <span class="time-value">{{ timeRange.current | date:'short' }}</span>
            </div>
          </div>
        </div>

        <!-- Time Slider -->
        <div class="time-slider-container" *ngIf="timeRange">
          <div class="slider-header">
            <span class="slider-label">Tiempo</span>
            <span class="slider-progress">{{ getTimeProgress() }}%</span>
          </div>
          
          <mat-slider 
            class="time-slider"
            [min]="0"
            [max]="getTimeSteps()"
            [step]="1"
            [(ngModel)]="currentTimeStep"
            (input)="onTimeSliderChange($event)"
            matTooltip="Arrastrar para cambiar el tiempo">
          </mat-slider>
          
          <mat-progress-bar 
            mode="determinate" 
            [value]="getTimeProgress()"
            class="time-progress-bar">
          </mat-progress-bar>
        </div>

        <!-- Time Controls -->
        <div class="time-controls">
          <div class="playback-controls">
            <button mat-icon-button 
                    (click)="goToStart()"
                    matTooltip="Ir al inicio">
              <mat-icon>skip_previous</mat-icon>
            </button>
            
            <button mat-icon-button 
                    (click)="stepBackward()"
                    [disabled]="isAtStart()"
                    matTooltip="Paso anterior">
              <mat-icon>chevron_left</mat-icon>
            </button>
            
            <button mat-fab 
                    color="primary"
                    (click)="togglePlayback()"
                    [matTooltip]="isPlaying ? 'Pausar' : 'Reproducir'">
              <mat-icon>{{ isPlaying ? 'pause' : 'play_arrow' }}</mat-icon>
            </button>
            
            <button mat-icon-button 
                    (click)="stepForward()"
                    [disabled]="isAtEnd()"
                    matTooltip="Paso siguiente">
              <mat-icon>chevron_right</mat-icon>
            </button>
            
            <button mat-icon-button 
                    (click)="goToEnd()"
                    matTooltip="Ir al final">
              <mat-icon>skip_next</mat-icon>
            </button>
          </div>

          <!-- Playback Speed -->
          <div class="playback-speed">
            <mat-form-field appearance="outline" class="speed-field">
              <mat-label>Velocidad</mat-label>
              <mat-select [(ngModel)]="playbackSpeed" (selectionChange)="onSpeedChange()">
                <mat-option [value]="0.25">0.25x</mat-option>
                <mat-option [value]="0.5">0.5x</mat-option>
                <mat-option [value]="1">1x</mat-option>
                <mat-option [value]="2">2x</mat-option>
                <mat-option [value]="4">4x</mat-option>
                <mat-option [value]="8">8x</mat-option>
              </mat-select>
            </mat-form-field>
          </div>
        </div>

        <!-- Time Step Configuration -->
        <div class="time-step-config">
          <mat-form-field appearance="outline" class="step-field">
            <mat-label>Paso temporal</mat-label>
            <mat-select [(ngModel)]="selectedTimeStep" (selectionChange)="onTimeStepChange()">
              <mat-option *ngFor="let step of availableTimeSteps" [value]="step">
                {{ step.label }}
              </mat-option>
            </mat-select>
          </mat-form-field>
        </div>

        <!-- Manual Time Input -->
        <div class="manual-time-input" *ngIf="showManualInput">
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Fecha y hora específica</mat-label>
            <input matInput 
                   [matDatepicker]="timePicker"
                   [(ngModel)]="manualTime"
                   (dateChange)="onManualTimeChange($event)">
            <mat-datepicker-toggle matSuffix [for]="timePicker"></mat-datepicker-toggle>
            <mat-datepicker #timePicker></mat-datepicker>
          </mat-form-field>
        </div>

        <!-- Advanced Options -->
        <div class="advanced-options">
          <button mat-button 
                  (click)="showManualInput = !showManualInput"
                  class="toggle-button">
            <mat-icon>{{ showManualInput ? 'expand_less' : 'expand_more' }}</mat-icon>
            {{ showManualInput ? 'Ocultar' : 'Mostrar' }} entrada manual
          </button>
          
          <button mat-button 
                  (click)="resetToCurrentTime()"
                  matTooltip="Volver al tiempo actual">
            <mat-icon>update</mat-icon>
            Tiempo actual
          </button>
        </div>

      </mat-card-content>
    </mat-card>
  `,
  styles: [`
    .temporal-control {
      width: 100%;
      max-width: 400px;
      margin: 16px 0;
    }

    .full-width {
      width: 100%;
    }

    .layer-selection {
      margin-bottom: 16px;
    }

    .time-range-display {
      margin-bottom: 16px;
      padding: 12px;
      background: #f5f5f5;
      border-radius: 4px;
    }

    .time-info {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .time-item {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
    }

    .time-item.current-time {
      font-weight: 500;
      color: #1976d2;
      border-top: 1px solid #ddd;
      padding-top: 4px;
      margin-top: 4px;
    }

    .time-label {
      color: #666;
    }

    .time-value {
      font-family: monospace;
    }

    .time-slider-container {
      margin-bottom: 16px;
    }

    .slider-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
      font-size: 12px;
    }

    .slider-label {
      font-weight: 500;
      color: #333;
    }

    .slider-progress {
      color: #1976d2;
      font-weight: 500;
    }

    .time-slider {
      width: 100%;
      margin-bottom: 8px;
    }

    .time-progress-bar {
      height: 4px;
      border-radius: 2px;
    }

    .time-controls {
      display: flex;
      flex-direction: column;
      gap: 16px;
      margin-bottom: 16px;
    }

    .playback-controls {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 8px;
    }

    .playback-speed {
      display: flex;
      justify-content: center;
    }

    .speed-field {
      min-width: 100px;
    }

    .time-step-config {
      margin-bottom: 16px;
    }

    .step-field {
      width: 100%;
    }

    .manual-time-input {
      margin-bottom: 16px;
    }

    .advanced-options {
      display: flex;
      flex-direction: column;
      gap: 8px;
      border-top: 1px solid #e0e0e0;
      padding-top: 16px;
    }

    .toggle-button {
      justify-content: flex-start;
    }

    /* Material overrides */
    ::ng-deep .time-slider .mat-slider-thumb {
      background-color: #1976d2;
    }

    ::ng-deep .time-slider .mat-slider-track-fill {
      background-color: #1976d2;
    }

    ::ng-deep .mat-card-header .mat-card-title {
      display: flex;
      align-items: center;
      gap: 8px;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TemporalControlComponent implements OnInit, OnDestroy, OnChanges {
  @Input() layers: Layer[] = [];
  @Input() autoPlay = false;
  @Input() defaultSpeed = 1;

  @Output() timeChanged = new EventEmitter<{ layer: Layer, time: Date }>();
  @Output() playbackStateChanged = new EventEmitter<boolean>();

  // Temporal layers and configuration
  temporalLayers: Layer[] = [];
  activeLayerId = 'all';
  timeRange: TimeRange | null = null;

  // Time control state
  currentTimeStep = 0;
  isPlaying = false;
  playbackSpeed = 1;
  selectedTimeStep: TimeStep | null = null;

  // Manual time input
  showManualInput = false;
  manualTime: Date | null = null;

  // Available time steps
  availableTimeSteps: TimeStep[] = [
    { value: 1, unit: 'minutes', label: '1 minuto' },
    { value: 5, unit: 'minutes', label: '5 minutos' },
    { value: 15, unit: 'minutes', label: '15 minutos' },
    { value: 30, unit: 'minutes', label: '30 minutos' },
    { value: 1, unit: 'hours', label: '1 hora' },
    { value: 3, unit: 'hours', label: '3 horas' },
    { value: 6, unit: 'hours', label: '6 horas' },
    { value: 12, unit: 'hours', label: '12 horas' },
    { value: 1, unit: 'days', label: '1 día' },
    { value: 7, unit: 'days', label: '1 semana' },
    { value: 1, unit: 'months', label: '1 mes' },
    { value: 1, unit: 'years', label: '1 año' }
  ];

  // Internal state
  private playbackInterval$ = new Subject<void>();
  private destroy$ = new Subject<void>();

  constructor(private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.playbackSpeed = this.defaultSpeed;
    this.selectedTimeStep = this.availableTimeSteps[6]; // Default to 6 hours
    this.updateTemporalLayers();
    
    if (this.autoPlay && this.hasTemporalLayers) {
      this.startPlayback();
    }
  }

  ngOnDestroy(): void {
    this.stopPlayback();
    this.destroy$.next();
    this.destroy$.complete();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['layers']) {
      this.updateTemporalLayers();
    }
  }

  /**
   * Check if there are temporal layers
   */
  get hasTemporalLayers(): boolean {
    return this.temporalLayers.length > 0;
  }

  /**
   * Update temporal layers from input layers
   */
  private updateTemporalLayers(): void {
    this.temporalLayers = this.layers.filter(layer => 
      layer.temporal && layer.temporal.enabled && layer.visible
    );

    if (this.temporalLayers.length > 0) {
      this.calculateTimeRange();
    } else {
      this.timeRange = null;
    }

    this.cdr.detectChanges();
  }

  /**
   * Calculate overall time range from all temporal layers
   */
  private calculateTimeRange(): void {
    if (this.temporalLayers.length === 0) {
      this.timeRange = null;
      return;
    }

    let earliestStart: Date | null = null;
    let latestEnd: Date | null = null;

    this.temporalLayers.forEach(layer => {
      if (layer.temporal && layer.temporal.timeRange) {
        const start = layer.temporal.timeRange.start;
        const end = layer.temporal.timeRange.end;

        if (!earliestStart || start < earliestStart) {
          earliestStart = start;
        }
        if (!latestEnd || end > latestEnd) {
          latestEnd = end;
        }
      }
    });

    if (earliestStart && latestEnd) {
      this.timeRange = {
        start: earliestStart,
        end: latestEnd,
        current: this.getCurrentTime() || earliestStart
      };

      // Update current time step based on current time
      this.updateCurrentTimeStep();
    }
  }

  /**
   * Get current time from active layers
   */
  private getCurrentTime(): Date | null {
    if (this.activeLayerId === 'all') {
      // Return the most recent current time from all layers
      let latestTime: Date | null = null;
      this.temporalLayers.forEach(layer => {
        if (layer.temporal?.currentTime) {
          if (!latestTime || layer.temporal.currentTime > latestTime) {
            latestTime = layer.temporal.currentTime;
          }
        }
      });
      return latestTime;
    } else {
      const layer = this.temporalLayers.find(l => l.id === this.activeLayerId);
      return layer?.temporal?.currentTime || null;
    }
  }

  /**
   * Update current time step based on current time
   */
  private updateCurrentTimeStep(): void {
    if (!this.timeRange || !this.selectedTimeStep) return;

    const totalSteps = this.getTimeSteps();
    const currentTime = this.timeRange.current.getTime();
    const startTime = this.timeRange.start.getTime();
    const endTime = this.timeRange.end.getTime();

    const progress = (currentTime - startTime) / (endTime - startTime);
    this.currentTimeStep = Math.round(progress * totalSteps);
  }

  /**
   * Get total number of time steps
   */
  getTimeSteps(): number {
    if (!this.timeRange || !this.selectedTimeStep) return 0;

    const totalDuration = this.timeRange.end.getTime() - this.timeRange.start.getTime();
    const stepDuration = this.getStepDurationInMs(this.selectedTimeStep);
    
    return Math.floor(totalDuration / stepDuration);
  }

  /**
   * Get time progress as percentage
   */
  getTimeProgress(): number {
    if (!this.timeRange) return 0;
    
    const totalSteps = this.getTimeSteps();
    if (totalSteps === 0) return 0;
    
    return Math.round((this.currentTimeStep / totalSteps) * 100);
  }

  /**
   * Handle active layer change
   */
  onActiveLayerChange(): void {
    this.calculateTimeRange();
  }

  /**
   * Handle time slider change
   */
  onTimeSliderChange(event: any): void {
    this.updateTimeFromStep(this.currentTimeStep);
  }

  /**
   * Update time from step number
   */
  private updateTimeFromStep(step: number): void {
    if (!this.timeRange || !this.selectedTimeStep) return;

    const stepDuration = this.getStepDurationInMs(this.selectedTimeStep);
    const newTime = new Date(this.timeRange.start.getTime() + (step * stepDuration));
    
    // Ensure time is within bounds
    const clampedTime = new Date(Math.max(
      this.timeRange.start.getTime(),
      Math.min(newTime.getTime(), this.timeRange.end.getTime())
    ));

    this.timeRange.current = clampedTime;
    this.emitTimeChange(clampedTime);
  }

  /**
   * Toggle playback
   */
  togglePlayback(): void {
    if (this.isPlaying) {
      this.stopPlayback();
    } else {
      this.startPlayback();
    }
  }

  /**
   * Start playback
   */
  private startPlayback(): void {
    if (!this.timeRange) return;

    this.isPlaying = true;
    this.playbackStateChanged.emit(true);

    const intervalMs = 1000 / this.playbackSpeed; // Base interval of 1 second

    interval(intervalMs)
      .pipe(takeUntil(this.playbackInterval$))
      .subscribe(() => {
        if (!this.isAtEnd()) {
          this.stepForward();
        } else {
          this.stopPlayback();
        }
      });
  }

  /**
   * Stop playback
   */
  private stopPlayback(): void {
    this.isPlaying = false;
    this.playbackStateChanged.emit(false);
    this.playbackInterval$.next();
  }

  /**
   * Step forward in time
   */
  stepForward(): void {
    if (!this.isAtEnd()) {
      this.currentTimeStep++;
      this.updateTimeFromStep(this.currentTimeStep);
    }
  }

  /**
   * Step backward in time
   */
  stepBackward(): void {
    if (!this.isAtStart()) {
      this.currentTimeStep--;
      this.updateTimeFromStep(this.currentTimeStep);
    }
  }

  /**
   * Go to start
   */
  goToStart(): void {
    this.currentTimeStep = 0;
    this.updateTimeFromStep(this.currentTimeStep);
  }

  /**
   * Go to end
   */
  goToEnd(): void {
    this.currentTimeStep = this.getTimeSteps();
    this.updateTimeFromStep(this.currentTimeStep);
  }

  /**
   * Check if at start
   */
  isAtStart(): boolean {
    return this.currentTimeStep <= 0;
  }

  /**
   * Check if at end
   */
  isAtEnd(): boolean {
    return this.currentTimeStep >= this.getTimeSteps();
  }

  /**
   * Handle speed change
   */
  onSpeedChange(): void {
    if (this.isPlaying) {
      this.stopPlayback();
      this.startPlayback();
    }
  }

  /**
   * Handle time step change
   */
  onTimeStepChange(): void {
    this.calculateTimeRange();
  }

  /**
   * Handle manual time change
   */
  onManualTimeChange(event: any): void {
    if (this.manualTime && this.timeRange) {
      // Clamp time to valid range
      const clampedTime = new Date(Math.max(
        this.timeRange.start.getTime(),
        Math.min(this.manualTime.getTime(), this.timeRange.end.getTime())
      ));

      this.timeRange.current = clampedTime;
      this.updateCurrentTimeStep();
      this.emitTimeChange(clampedTime);
    }
  }

  /**
   * Reset to current time
   */
  resetToCurrentTime(): void {
    if (this.timeRange) {
      this.timeRange.current = new Date();
      this.updateCurrentTimeStep();
      this.emitTimeChange(this.timeRange.current);
    }
  }

  /**
   * Emit time change event
   */
  private emitTimeChange(time: Date): void {
    if (this.activeLayerId === 'all') {
      this.temporalLayers.forEach(layer => {
        this.timeChanged.emit({ layer, time });
      });
    } else {
      const layer = this.temporalLayers.find(l => l.id === this.activeLayerId);
      if (layer) {
        this.timeChanged.emit({ layer, time });
      }
    }
  }

  /**
   * Get step duration in milliseconds
   */
  private getStepDurationInMs(step: TimeStep): number {
    const multipliers = {
      milliseconds: 1,
      seconds: 1000,
      minutes: 60 * 1000,
      hours: 60 * 60 * 1000,
      days: 24 * 60 * 60 * 1000,
      weeks: 7 * 24 * 60 * 60 * 1000,
      months: 30 * 24 * 60 * 60 * 1000, // Approximate
      years: 365 * 24 * 60 * 60 * 1000 // Approximate
    };

    return step.value * multipliers[step.unit];
  }
}