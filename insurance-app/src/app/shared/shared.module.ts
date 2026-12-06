import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { ButtonComponent } from './components/button/button.component';
import { CardComponent } from './components/card/card.component';
import { BadgeComponent } from './components/badge/badge.component';
import { StatCardComponent } from './components/stat-card/stat-card.component';
import { DataTableComponent } from './components/data-table/data-table.component';
import { ModalComponent } from './components/modal/modal.component';
import { FormFieldComponent } from './components/form-field/form-field.component';
import { PageHeaderComponent } from './components/page-header/page-header.component';
import { EmptyStateComponent } from './components/empty-state/empty-state.component';
import { SpinnerComponent } from './components/spinner/spinner.component';
import { ToastContainerComponent } from './components/toast-container/toast-container.component';

import { HighlightDirective } from './directives/highlight.directive';
import { ClickOutsideDirective } from './directives/click-outside.directive';
import { AutofocusDirective } from './directives/autofocus.directive';

import { CurrencyFormatPipe } from './pipes/currency-format.pipe';
import { StatusColorPipe } from './pipes/status-color.pipe';
import { TimeAgoPipe } from './pipes/time-ago.pipe';

const COMPONENTS = [
  ButtonComponent,
  CardComponent,
  BadgeComponent,
  StatCardComponent,
  DataTableComponent,
  ModalComponent,
  FormFieldComponent,
  PageHeaderComponent,
  EmptyStateComponent,
  SpinnerComponent,
  ToastContainerComponent
];

const DIRECTIVES = [HighlightDirective, ClickOutsideDirective, AutofocusDirective];
const PIPES = [CurrencyFormatPipe, StatusColorPipe, TimeAgoPipe];

@NgModule({
  declarations: [...COMPONENTS, ...DIRECTIVES, ...PIPES],
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule],
  exports: [...COMPONENTS, ...DIRECTIVES, ...PIPES, CommonModule, FormsModule, ReactiveFormsModule]
})
export class SharedModule {}
