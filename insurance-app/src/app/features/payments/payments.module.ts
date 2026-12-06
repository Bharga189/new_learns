import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared.module';
import { PaymentsRoutingModule } from './payments-routing.module';
import { PaymentDetailComponent } from './payment-detail/payment-detail.component';
import { PaymentFormComponent } from './payment-form/payment-form.component';
import { PaymentListComponent } from './payment-list/payment-list.component';

@NgModule({
  declarations: [PaymentListComponent, PaymentFormComponent, PaymentDetailComponent],
  imports: [SharedModule, PaymentsRoutingModule]
})
export class PaymentsModule {}
