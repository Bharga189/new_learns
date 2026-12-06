import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouterModule } from '@angular/router';
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';
import { AuthInterceptor } from 'shared';
import { RemoteRootComponent } from './remote-root.component';

@NgModule({
  declarations: [RemoteRootComponent],
  imports: [
    BrowserModule,
    HttpClientModule,
    RouterModule.forRoot([
      { path: '', pathMatch: 'full', redirectTo: 'payments' },
      {
        path: 'payments',
        loadChildren: () =>
          import('./features/payments/payments.module').then((m) => m.PaymentsModule)
      }
    ])
  ],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }
  ],
  bootstrap: [RemoteRootComponent]
})
export class RemoteAppModule {}
