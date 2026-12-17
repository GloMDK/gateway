import { Component } from '@angular/core';
import {MatTab, MatTabGroup, MatTabLabel} from '@angular/material/tabs';
import {MatIconModule} from '@angular/material/icon';
import {ShopComponent} from '../shop/shop.component';
import {AnalyticsComponent} from '../analytics/analytics.component';
import {RatesComponent} from '../rates/rates.component';
import {ResearchComponent} from '../research/research.component';

@Component({
  selector: 'app-root',
  imports: [ShopComponent, AnalyticsComponent, RatesComponent, ResearchComponent, MatTab, MatTabGroup, MatTabLabel, MatIconModule],
  templateUrl: './app.component.html',
  standalone: true,
  styleUrl: './app.component.css'
})
export class AppComponent {
  title = 'front';
}
