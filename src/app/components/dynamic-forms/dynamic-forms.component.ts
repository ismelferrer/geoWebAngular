import { 
  Component, 
  Input, 
  Output, 
  EventEmitter, 
  OnInit, 
  OnChanges, 
  SimpleChanges,
  ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSliderModule } from '@angular/material/slider';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCardModule } from '@angular/material/card';

export interface FormFieldConfig {
  key: string;
  type: 'text' | 'number' | 'select' | 'checkbox' | 'slider' | 'date' | 'datetime' | 'color' | 'range';
  label: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  value?: any;
  options?: { value: any; label: string }[];
  min?: number;
  max?: number;
  step?: number;
  validators?: any[];
  tooltip?: string;
  description?: string;
  group?: string;
  order?: number;
  dependsOn?: string;
  showWhen?: (values: any) => boolean;
}

export interface FormGroupConfig {
  name: string;
  label: string;
  description?: string;
  expanded?: boolean;
  fields: FormFieldConfig[];
}

@Component({
  selector: 'app-dynamic-forms',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatSliderModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatCardModule
  ],
  template: `
    <div class="dynamic-form" *ngIf="form">
      <form [formGroup]="form" (ngSubmit)="onSubmit()">
        
        <!-- Ungrouped Fields -->
        <div *ngIf="ungroupedFields.length > 0" class="form-section">
          <div *ngFor="let field of ungroupedFields" class="form-field">
            <ng-container [ngSwitch]="field.type">
              
              <!-- Text Input -->
              <mat-form-field *ngSwitchCase="'text'" appearance="outline" class="full-width">
                <mat-label>{{ field.label }}</mat-label>
                <input matInput 
                       [formControlName]="field.key"
                       [placeholder]="field.placeholder || ''"
                       [matTooltip]="field.tooltip || ''">
                <mat-icon matSuffix *ngIf="field.tooltip" matTooltip="{{ field.tooltip }}">info</mat-icon>
                <mat-error *ngIf="form.get(field.key)?.hasError('required')">
                  {{ field.label }} es requerido
                </mat-error>
              </mat-form-field>

              <!-- Number Input -->
              <mat-form-field *ngSwitchCase="'number'" appearance="outline" class="full-width">
                <mat-label>{{ field.label }}</mat-label>
                <input matInput 
                       type="number"
                       [formControlName]="field.key"
                       [placeholder]="field.placeholder || ''"
                       [min]="field.min"
                       [max]="field.max"
                       [step]="field.step"
                       [matTooltip]="field.tooltip || ''">
                <mat-icon matSuffix *ngIf="field.tooltip" matTooltip="{{ field.tooltip }}">info</mat-icon>
                <mat-error *ngIf="form.get(field.key)?.hasError('required')">
                  {{ field.label }} es requerido
                </mat-error>
                <mat-error *ngIf="form.get(field.key)?.hasError('min')">
                  El valor mínimo es {{ field.min }}
                </mat-error>
                <mat-error *ngIf="form.get(field.key)?.hasError('max')">
                  El valor máximo es {{ field.max }}
                </mat-error>
              </mat-form-field>

              <!-- Select -->
              <mat-form-field *ngSwitchCase="'select'" appearance="outline" class="full-width">
                <mat-label>{{ field.label }}</mat-label>
                <mat-select [formControlName]="field.key" [matTooltip]="field.tooltip || ''">
                  <mat-option *ngFor="let option of field.options" [value]="option.value">
                    {{ option.label }}
                  </mat-option>
                </mat-select>
                <mat-icon matSuffix *ngIf="field.tooltip" matTooltip="{{ field.tooltip }}">info</mat-icon>
                <mat-error *ngIf="form.get(field.key)?.hasError('required')">
                  {{ field.label }} es requerido
                </mat-error>
              </mat-form-field>

              <!-- Checkbox -->
              <div *ngSwitchCase="'checkbox'" class="checkbox-field">
                <mat-checkbox [formControlName]="field.key" [matTooltip]="field.tooltip || ''">
                  {{ field.label }}
                </mat-checkbox>
                <mat-icon *ngIf="field.tooltip" matTooltip="{{ field.tooltip }}" class="field-info">info</mat-icon>
              </div>

              <!-- Slider -->
              <div *ngSwitchCase="'slider'" class="slider-field">
                <label class="slider-label">{{ field.label }}</label>
                <div class="slider-container">
                  <span class="slider-min">{{ field.min || 0 }}</span>
                  <mat-slider 
                    class="slider"
                    [min]="field.min || 0"
                    [max]="field.max || 100"
                    [step]="field.step || 1"
                    [formControlName]="field.key"
                    [matTooltip]="field.tooltip || ''">
                  </mat-slider>
                  <span class="slider-max">{{ field.max || 100 }}</span>
                  <span class="slider-value">{{ form.get(field.key)?.value }}</span>
                </div>
                <mat-icon *ngIf="field.tooltip" matTooltip="{{ field.tooltip }}" class="field-info">info</mat-icon>
              </div>

              <!-- Date -->
              <mat-form-field *ngSwitchCase="'date'" appearance="outline" class="full-width">
                <mat-label>{{ field.label }}</mat-label>
                <input matInput 
                       [matDatepicker]="picker"
                       [formControlName]="field.key"
                       [matTooltip]="field.tooltip || ''">
                <mat-datepicker-toggle matSuffix [for]="picker"></mat-datepicker-toggle>
                <mat-datepicker #picker></mat-datepicker>
                <mat-error *ngIf="form.get(field.key)?.hasError('required')">
                  {{ field.label }} es requerido
                </mat-error>
              </mat-form-field>

              <!-- DateTime -->
              <mat-form-field *ngSwitchCase="'datetime'" appearance="outline" class="full-width">
                <mat-label>{{ field.label }}</mat-label>
                <input matInput 
                       type="datetime-local"
                       [formControlName]="field.key"
                       [matTooltip]="field.tooltip || ''">
                <mat-icon matSuffix *ngIf="field.tooltip" matTooltip="{{ field.tooltip }}">info</mat-icon>
                <mat-error *ngIf="form.get(field.key)?.hasError('required')">
                  {{ field.label }} es requerido
                </mat-error>
              </mat-form-field>

              <!-- Color -->
              <div *ngSwitchCase="'color'" class="color-field">
                <label class="color-label">{{ field.label }}</label>
                <input type="color" 
                       [formControlName]="field.key"
                       class="color-input"
                       [matTooltip]="field.tooltip || ''">
                <mat-icon *ngIf="field.tooltip" matTooltip="{{ field.tooltip }}" class="field-info">info</mat-icon>
              </div>

              <!-- Range -->
              <div *ngSwitchCase="'range'" class="range-field">
                <label class="range-label">{{ field.label }}</label>
                <div class="range-inputs">
                  <mat-form-field appearance="outline" class="range-input">
                    <mat-label>Desde</mat-label>
                    <input matInput 
                           type="number"
                           [formControlName]="field.key + '_min'"
                           [min]="field.min"
                           [max]="field.max">
                  </mat-form-field>
                  <span class="range-separator">-</span>
                  <mat-form-field appearance="outline" class="range-input">
                    <mat-label>Hasta</mat-label>
                    <input matInput 
                           type="number"
                           [formControlName]="field.key + '_max'"
                           [min]="field.min"
                           [max]="field.max">
                  </mat-form-field>
                </div>
                <mat-icon *ngIf="field.tooltip" matTooltip="{{ field.tooltip }}" class="field-info">info</mat-icon>
              </div>

            </ng-container>

            <!-- Field Description -->
            <div *ngIf="field.description" class="field-description">
              {{ field.description }}
            </div>
          </div>
        </div>

        <!-- Grouped Fields -->
        <mat-card *ngFor="let group of groupedFields" class="form-group">
          <mat-card-header>
            <mat-card-title>{{ group.label }}</mat-card-title>
            <mat-card-subtitle *ngIf="group.description">{{ group.description }}</mat-card-subtitle>
          </mat-card-header>
          
          <mat-card-content>
            <div *ngFor="let field of group.fields" class="form-field">
              <!-- Same field templates as above, but for grouped fields -->
              <!-- This would be the same ngSwitch content repeated -->
            </div>
          </mat-card-content>
        </mat-card>

        <!-- Form Actions -->
        <div class="form-actions" *ngIf="showActions">
          <button mat-button 
                  type="button" 
                  (click)="onReset()"
                  [disabled]="loading">
            Restablecer
          </button>
          <button mat-raised-button 
                  color="primary" 
                  type="submit"
                  [disabled]="form.invalid || loading">
            {{ submitLabel }}
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .dynamic-form {
      width: 100%;
    }

    .form-section {
      margin-bottom: 24px;
    }

    .form-field {
      margin-bottom: 16px;
    }

    .full-width {
      width: 100%;
    }

    .checkbox-field,
    .color-field,
    .slider-field,
    .range-field {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 16px;
    }

    .field-info {
      font-size: 16px;
      color: #666;
      cursor: help;
    }

    .slider-label,
    .color-label,
    .range-label {
      font-weight: 500;
      color: rgba(0, 0, 0, 0.87);
      min-width: 120px;
    }

    .slider-container {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
    }

    .slider {
      flex: 1;
    }

    .slider-min,
    .slider-max,
    .slider-value {
      font-size: 12px;
      color: #666;
      min-width: 30px;
      text-align: center;
    }

    .slider-value {
      font-weight: 500;
      color: #1976d2;
    }

    .color-input {
      width: 40px;
      height: 40px;
      border: none;
      border-radius: 4px;
      cursor: pointer;
    }

    .range-inputs {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
    }

    .range-input {
      flex: 1;
    }

    .range-separator {
      color: #666;
      font-weight: 500;
    }

    .form-group {
      margin-bottom: 24px;
    }

    .form-actions {
      display: flex;
      gap: 16px;
      justify-content: flex-end;
      margin-top: 24px;
      padding-top: 16px;
      border-top: 1px solid #e0e0e0;
    }

    .field-description {
      font-size: 12px;
      color: #666;
      margin-top: 4px;
      line-height: 1.4;
    }

    /* Material overrides */
    ::ng-deep .mat-form-field-appearance-outline .mat-form-field-outline {
      color: rgba(0, 0, 0, 0.12);
    }

    ::ng-deep .mat-slider-thumb {
      background-color: #1976d2;
    }

    ::ng-deep .mat-slider-track-fill {
      background-color: #1976d2;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DynamicFormsComponent implements OnInit, OnChanges {
  @Input() fields: FormFieldConfig[] = [];
  @Input() groups: FormGroupConfig[] = [];
  @Input() initialValues: any = {};
  @Input() submitLabel = 'Aplicar';
  @Input() showActions = true;
  @Input() loading = false;

  @Output() formSubmit = new EventEmitter<any>();
  @Output() formChange = new EventEmitter<any>();
  @Output() formReset = new EventEmitter<void>();

  form!: FormGroup;
  ungroupedFields: FormFieldConfig[] = [];
  groupedFields: FormGroupConfig[] = [];

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.buildForm();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['fields'] || changes['groups'] || changes['initialValues']) {
      this.buildForm();
    }
  }

  /**
   * Build reactive form from field configuration
   */
  private buildForm(): void {
    const formControls: any = {};
    const allFields = [...this.fields, ...this.getAllGroupFields()];

    // Separate grouped and ungrouped fields
    this.ungroupedFields = this.fields.filter(field => !field.group);
    this.groupedFields = this.groups;

    // Create form controls
    allFields.forEach(field => {
      const validators = this.buildValidators(field);
      const initialValue = this.initialValues[field.key] !== undefined 
        ? this.initialValues[field.key] 
        : field.value;

      formControls[field.key] = [
        { value: initialValue, disabled: field.disabled || false },
        validators
      ];

      // Handle range fields (create separate min/max controls)
      if (field.type === 'range') {
        formControls[field.key + '_min'] = [
          { 
            value: this.initialValues[field.key + '_min'] || field.min || 0, 
            disabled: field.disabled || false 
          },
          validators
        ];
        formControls[field.key + '_max'] = [
          { 
            value: this.initialValues[field.key + '_max'] || field.max || 100, 
            disabled: field.disabled || false 
          },
          validators
        ];
      }
    });

    this.form = this.fb.group(formControls);

    // Setup form change subscription
    this.form.valueChanges.subscribe(values => {
      this.handleFormChange(values);
    });
  }

  /**
   * Get all fields from groups
   */
  private getAllGroupFields(): FormFieldConfig[] {
    return this.groups.reduce((fields, group) => {
      return [...fields, ...group.fields];
    }, [] as FormFieldConfig[]);
  }

  /**
   * Build validators for field
   */
  private buildValidators(field: FormFieldConfig): any[] {
    const validators: any[] = [];

    if (field.required) {
      validators.push(Validators.required);
    }

    if (field.type === 'number' || field.type === 'slider') {
      if (field.min !== undefined) {
        validators.push(Validators.min(field.min));
      }
      if (field.max !== undefined) {
        validators.push(Validators.max(field.max));
      }
    }

    if (field.validators) {
      validators.push(...field.validators);
    }

    return validators;
  }

  /**
   * Handle form value changes
   */
  private handleFormChange(values: any): void {
    // Process conditional field visibility
    this.updateFieldVisibility(values);
    
    // Emit form change event
    this.formChange.emit(values);
  }

  /**
   * Update field visibility based on conditions
   */
  private updateFieldVisibility(values: any): void {
    const allFields = [...this.fields, ...this.getAllGroupFields()];
    
    allFields.forEach(field => {
      if (field.showWhen) {
        const shouldShow = field.showWhen(values);
        const control = this.form.get(field.key);
        
        if (control) {
          if (shouldShow && control.disabled) {
            control.enable();
          } else if (!shouldShow && control.enabled) {
            control.disable();
          }
        }
      }
    });
  }

  /**
   * Handle form submission
   */
  onSubmit(): void {
    if (this.form.valid) {
      const values = this.processFormValues(this.form.value);
      this.formSubmit.emit(values);
    } else {
      this.markFormGroupTouched(this.form);
    }
  }

  /**
   * Handle form reset
   */
  onReset(): void {
    this.form.reset();
    
    // Reset to initial values
    Object.keys(this.initialValues).forEach(key => {
      const control = this.form.get(key);
      if (control) {
        control.setValue(this.initialValues[key]);
      }
    });

    this.formReset.emit();
  }

  /**
   * Process form values before emission
   */
  private processFormValues(rawValues: any): any {
    const processedValues = { ...rawValues };

    // Handle range fields - combine min/max into single object
    const allFields = [...this.fields, ...this.getAllGroupFields()];
    allFields
      .filter(field => field.type === 'range')
      .forEach(field => {
        processedValues[field.key] = {
          min: rawValues[field.key + '_min'],
          max: rawValues[field.key + '_max']
        };
        delete processedValues[field.key + '_min'];
        delete processedValues[field.key + '_max'];
      });

    return processedValues;
  }

  /**
   * Mark all form fields as touched (for validation display)
   */
  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();

      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  /**
   * Get current form values
   */
  getFormValues(): any {
    return this.processFormValues(this.form.value);
  }

  /**
   * Set form values
   */
  setFormValues(values: any): void {
    Object.keys(values).forEach(key => {
      const control = this.form.get(key);
      if (control) {
        control.setValue(values[key]);
      }
    });
  }

  /**
   * Check if form is valid
   */
  isFormValid(): boolean {
    return this.form.valid;
  }

  /**
   * Get form validation errors
   */
  getFormErrors(): any {
    const errors: any = {};
    Object.keys(this.form.controls).forEach(key => {
      const control = this.form.get(key);
      if (control && control.errors) {
        errors[key] = control.errors;
      }
    });
    return errors;
  }
}