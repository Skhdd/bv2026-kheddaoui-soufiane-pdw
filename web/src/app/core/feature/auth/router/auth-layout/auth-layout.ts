import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Brand } from '@core/component';

@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, Brand],
  templateUrl: './auth-layout.html',
  styleUrl: './auth-layout.scss',
})
export class AuthLayout {}
