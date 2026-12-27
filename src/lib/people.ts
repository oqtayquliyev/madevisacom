// The people shown on the landing page and where they are based. Pure data.
import type { Country } from '../components/Flag.tsx';
import type { RoleKey } from './roles.ts';

export const COUNTRY_OF: Record<string, Country> = {
  'Priya Nair': 'in', 'Daniel Brooks': 'us', 'Leila Haddad': 'eg', 'Tomás Rivera': 'es', 'Hannah Weiss': 'de', 'Kofi Mensah': 'gh',
  'Marcus Lee': 'ca', 'Anika Sharma': 'in', 'Viktor Novak': 'pl', 'Sofia Alvarez': 'es', 'Ravi Patel': 'in', 'Grace Okoye': 'ng',
  'Elena Petrova': 'ua', 'Nora Lindqvist': 'se', 'Ben Carter': 'ca', 'Amara Diallo': 'gb', 'Jun Park': 'jp', 'Maya Fischer': 'de',
  'Jonas Berg': 'se', 'Ibrahim Yusuf': 'tr', 'Chloe Martin': 'fr', 'Diego Torres': 'br', 'Aisha Rahman': 'gb', 'Henrik Olsen': 'se',
  'Sara Lindgren': 'se', 'Lucas Meyer': 'nl', 'Zoe Andersson': 'se', 'Omar Haddad': 'eg', 'Lena Fischer': 'de', 'Tariq Aziz': 'gb',
  'Mateo Cruz': 'es', 'Elif Demir': 'tr', 'Noah Kim': 'us', 'Ines Costa': 'br', 'Pavel Ivanov': 'ua', 'Hana Sato': 'jp',
  'Mira Okafor': 'ng', 'Nigar Hasanova': 'az', 'Rashad Mammadov': 'az', 'Giulia Romano': 'it', 'Liam Murphy': 'ie',
};

export interface HeroSeat {
  role: RoleKey;
  name: string;
  country: Country;
  cents: number;
}

export interface HeroScenario {
  product: string;
  seed: string;
  kind: 'deck' | 'app' | 'emails';
  client: string;
  clientCountry: Country;
  seats: HeroSeat[];
}

/** Three different tables, three different prices, 3 to 5 seats each. Seats are listed in working order. */
export const HERO_SCENARIOS: HeroScenario[] = [
  {
    product: 'Fernlight pitch deck',
    seed: 'deck',
    kind: 'deck',
    client: 'Priya Nair',
    clientCountry: 'in',
    seats: [
      { role: 'analyst', name: 'Leila Haddad', country: 'eg', cents: 3000 },
      { role: 'copywriter', name: 'Hannah Weiss', country: 'de', cents: 2500 },
      { role: 'designer', name: 'Tomás Rivera', country: 'es', cents: 3500 },
      { role: 'investor', name: 'Daniel Brooks', country: 'us', cents: 3000 },
    ],
  },
  {
    product: 'Stackbloom habit app',
    seed: 'app',
    kind: 'app',
    client: 'Jonas Berg',
    clientCountry: 'se',
    seats: [
      { role: 'analyst', name: 'Mira Okafor', country: 'ng', cents: 4000 },
      { role: 'designer', name: 'Ravi Patel', country: 'in', cents: 4500 },
      { role: 'developer', name: 'Ibrahim Yusuf', country: 'tr', cents: 6000 },
      { role: 'tester', name: 'Chloe Martin', country: 'fr', cents: 4000 },
      { role: 'user', name: 'Diego Torres', country: 'br', cents: 2500 },
    ],
  },
  {
    product: 'Pocketledger emails',
    seed: 'emails',
    kind: 'emails',
    client: 'Elena Petrova',
    clientCountry: 'ua',
    seats: [
      { role: 'copywriter', name: 'Ben Carter', country: 'ca', cents: 2500 },
      { role: 'humanizer', name: 'Nora Lindqvist', country: 'se', cents: 2500 },
      { role: 'user', name: 'Nigar Hasanova', country: 'az', cents: 1500 },
    ],
  },
];
