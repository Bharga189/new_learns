import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared.module';
import { PoliciesRoutingModule } from './policies-routing.module';
import { PolicyDetailComponent } from './policy-detail/policy-detail.component';
import { PolicyFormComponent } from './policy-form/policy-form.component';
import { PolicyListComponent } from './policy-list/policy-list.component';

@NgModule({
  declarations: [PolicyListComponent, PolicyFormComponent, PolicyDetailComponent],
  imports: [SharedModule, PoliciesRoutingModule]
})
export class PoliciesModule {}
