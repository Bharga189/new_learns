import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouterModule } from '@angular/router';
import { RemoteRootComponent } from './remote-root.component';

@NgModule({
  declarations: [RemoteRootComponent],
  imports: [
    BrowserModule,
    RouterModule.forRoot([
      { path: '', pathMatch: 'full', redirectTo: 'customers' },
      {
        path: 'customers',
        loadChildren: () =>
          import('./features/customers/customers.module').then((m) => m.CustomersModule)
      }
    ])
  ],
  bootstrap: [RemoteRootComponent]
})
export class RemoteAppModule {}
