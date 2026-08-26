import { ParticipantProfile, DominicanBankConfig, AuctionWinnerRecord } from '../types';

export const INITIAL_PROFILES: ParticipantProfile[] = [];

export const INITIAL_BANKS: DominicanBankConfig[] = [
  {
    id: 'bpd',
    name: 'Banco Popular Dominicano',
    shortName: 'Popular',
    accountNumber: '798452103',
    accountType: 'Corriente en Pesos (DOP)',
    rnc: '1-01-00000-0',
    accountHolder: 'TOP RD MEDIA GROUP SRL',
    instructions: 'Realizar transferencia al paso (ACH / LBTR) o depósito directo en sucursal / cajero automático.',
    badge: 'Popular',
    isActive: true,
  },
  {
    id: 'banreservas',
    name: 'Banco de Reservas de la República Dominicana',
    shortName: 'Banreservas',
    accountNumber: '9601458721',
    accountType: 'Corriente en Pesos (DOP)',
    rnc: '1-01-00000-0',
    accountHolder: 'TOP RD MEDIA GROUP SRL',
    instructions: 'Acepta depósitos en subagentes bancarios Banreservas y transferencias interbancarias directas.',
    badge: 'Banreservas',
    isActive: true,
  },
  {
    id: 'bhd',
    name: 'Banco BHD',
    shortName: 'BHD',
    accountNumber: '2456789012',
    accountType: 'Ahorros en Pesos (DOP)',
    rnc: '1-01-00000-0',
    accountHolder: 'TOP RD MEDIA GROUP SRL',
    instructions: 'Transferencias vía Internet Banking BHD o cajeros de la red.',
    badge: 'BHD',
    isActive: true,
  },
];

export const INITIAL_HALL_OF_FAME: AuctionWinnerRecord[] = [];

