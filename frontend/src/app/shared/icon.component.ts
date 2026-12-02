import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const PATHS = {
  mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3',
  headphones: 'M4 15v-2a8 8 0 0 1 16 0v2M4 15h3v5H5.5A1.5 1.5 0 0 1 4 18.5ZM20 15h-3v5h1.5a1.5 1.5 0 0 0 1.5-1.5Z',
  book: 'M12 6.5C10 5 7 4.500 3.500 5v13.500C7 18 10 18.500 12 20c2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500ZM12 6.500V20',
  pen: 'M4 20l1-4.500L16.500 4a2.100 2.100 0 0 1 3 0l.500.500a2.100 2.100 0 0 1 0 3L8.500 19 4 20ZM14 6.500l3.500 3.500',
  notes: 'M6 3.500h12v17H6ZM9.500 8h5M9.500 12h5M9.500 16h3',
  home: 'M4 11l8-7 8 7v9h-5.500v-5.500h-5V20H4Z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20.500 20.500 16 16',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15ZM10 21h4',
  chat: 'M4 5h16v11H10l-4 4v-4H4Z',
  user: 'M12 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.500 20.500c.700-4 3.500-6 7.500-6s6.800 2 7.500 6',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2.500V5M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300 7 7M17 17l1.700 1.700M18.700 5.300 17 7M7 17l-1.700 1.700',
  moon: 'M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z',
  play: 'M7 4.500v15l12-7.500Z',
  pause: 'M8 5v14M16 5v14',
  stop: 'M6.500 6.500h11v11h-11Z',
  back: 'M4 12a8 8 0 1 1 2.500 5.800M4 6v6h6',
  check: 'M5 12.500l4.500 4.500L19 7.500',
  x: 'M6 6l12 12M18 6 6 18',
  flag: 'M6 21V4h12l-2.500 4 2.500 4H6',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  left: 'M19 12H5M11 6l-6 6 6 6',
  volume: 'M4 9.500h3.500L12 6v12l-4.500-3.500H4ZM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11',
  send: 'M4 12 20 4l-5 16-3.500-6.500Z',
  download: 'M12 4v11M7.500 10.500 12 15l4.500-4.500M5 19.500h14',
  trash: 'M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13M10.500 11v5M13.500 11v5',
  eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  shrink: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
  clock: 'M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17ZM12 7.500V12l3 2',
  shield: 'M12 3l7.500 2.500V12c0 4.500-3 7.500-7.500 9-4.500-1.500-7.500-4.500-7.500-9V5.500Z',
  info: 'M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17ZM12 11v5.500M12 7.500v.200',
  shuffle: 'M3.500 7h3c5 0 6 10 11 10h3M17.500 14l3 3-3 3M3.500 17h3c1.700 0 2.900-1.200 3.900-2.800M13 9.500C14 8 15.500 7 17.500 7h3M17.500 4l3 3-3 3'
} as const;
export type IconName = keyof typeof PATHS;

@Component({
  selector: 'app-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 24 24" [attr.width]="size()" [attr.height]="size()" fill="none" stroke="currentColor"
      stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path [attr.d]="d()" [attr.fill]="solid() ? 'currentColor' : 'none'" />
    </svg>
  `,
  styles: `:host { display: inline-flex; flex: none; }`
})
export class IconComponent {
  readonly name = input.required<IconName>();
  readonly size = input(20);
  readonly d = computed(() => PATHS[this.name()]);
  readonly solid = computed(() => ['play', 'stop'].includes(this.name()));
}
