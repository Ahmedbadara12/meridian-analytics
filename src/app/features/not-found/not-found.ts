import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <div class="wrap">
      <p class="eyebrow">404</p>
      <h1>That page is not part of this dashboard</h1>
      <p class="lede">The analytics workspace lives on a single page. Head back to the overview.</p>
      <a routerLink="/" class="btn btn--primary">Back to overview</a>
    </div>
  `,
  styles: `
    .wrap {
      max-width: 520px;
      margin: 0 auto;
      padding: 120px 24px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }

    h1 {
      font-size: 24px;
    }

    .lede {
      color: var(--muted);
      font-size: 13.5px;
    }

    .btn {
      margin-top: 8px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFound {}
