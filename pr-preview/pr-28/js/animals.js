// animals.js – definicje kart zwierząt i ich zdolności

export const ANIMALS = [
  {
    id: 'swan',
    name: 'Łabędź',
    emoji: '🦢',
    color: '#e3f2fd',
    pawnColor: '#1565C0',
    abilities: [
      'Nie zatrzymuje się na polach rzeki',
      'Ignoruje pola bagna',
      'Wyrzucając 6 → może przelecieć o 9 pól (raz na kolejkę)'
    ]
  },
  {
    id: 'donkey',
    name: 'Osioł',
    emoji: '🐴',
    color: '#fce4ec',
    pawnColor: '#880E4F',
    abilities: [
      'Nie ucieka przed orłem',
      'Wyrzucając 6 → rzuca jeszcze raz i dodaje wynik (raz na kolejkę)',
      'Stojąc 1 pole od źródła → może przejść na źródło i dostać dodatkowy ruch (raz na kolejkę)'
    ]
  },
  {
    id: 'fox',
    name: 'Lis',
    emoji: '🦊',
    color: '#fff3e0',
    pawnColor: '#E65100',
    abilities: [
      'Po lądowaniu na polu specjalnym może rzucić kostką – wypadnie 6 → ignoruje pole',
      'Nie traci kolejki na polach lasu',
      'Nie działa na niego magiczna mgła'
    ]
  },
  {
    id: 'frog',
    name: 'Żaba',
    emoji: '🐸',
    color: '#e8f5e9',
    pawnColor: '#1B5E20',
    abilities: [
      'Może odjąć 1 od wyniku rzutu',
      'Na polu rzeki rzuć kostką – 4,5,6 → nie zatrzymujesz się',
      'Na polu bagna ma dodatkowy ruch (raz na kolejkę)'
    ]
  },
  {
    id: 'wolf',
    name: 'Wilk',
    emoji: '🐺',
    color: '#ede7f6',
    pawnColor: '#4A148C',
    abilities: [
      'Jeśli po ruchu inny pionek jest do 3 pól przed nim → może go dogonić (raz na kolejkę)',
      'Na polu rzeki rzuć kostką – 4,5,6 → nie zatrzymujesz się',
      'Na polu orła rzuć kostką – 4,5,6 → nie musisz uciekać'
    ]
  },
  {
    id: 'cat',
    name: 'Kot',
    emoji: '🐱',
    color: '#fff8e1',
    pawnColor: '#F57F17',
    abilities: [
      'Na polu skrótu rzuć kostką – 4,5,6 → możesz skorzystać ze skrótu',
      'Na polu lasu rzuć kostką – 4,5,6 → nie tracisz kolejki',
      'Na polu mgły rzuć kostką – 4,5,6 → ignorujesz pole'
    ]
  },
  {
    id: 'cricket',
    name: 'Świerszcz',
    emoji: '🦗',
    color: '#e0f2f1',
    pawnColor: '#004D40',
    abilities: [
      'Wyrzucając 1 → może przesunąć się o 1, 2 lub 3 pola (do wyboru)',
      'Nie ucieka przed orłem',
      'Na polu lasu lub bagna rzuć kostką – 4,5,6 → ignorujesz pole'
    ]
  }
];

// Szybkie wyszukiwanie po id
export function getAnimal(id) {
  return ANIMALS.find(a => a.id === id) || null;
}
