import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared.module';
import { ClaimsRoutingModule } from './claims-routing.module';
import { ClaimDetailComponent } from './claim-detail/claim-detail.component';
import { ClaimFormComponent } from './claim-form/claim-form.component';
import { ClaimListComponent } from './claim-list/claim-list.component';

@NgModule({
  declarations: [ClaimListComponent, ClaimFormComponent, ClaimDetailComponent],
  imports: [SharedModule, ClaimsRoutingModule]
})
export class ClaimsModule {}
