// effects.js – efekty pól specjalnych; czysta logika, bez DOM

import { BOARD, START_FIELD } from './board.js';

export function* applyField(ctx, player, ignoreAnimal = false) {
  const field = BOARD[player.position];
  const animal = ignoreAnimal ? null : player.animalId;

  if (!field || field.type === 'normal' || field.type === 'start' || field.type === 'meta') {
    return false;
  }

  switch (field.type) {
    case 'river':   return yield* river(ctx, player, animal);
    case 'forest':  return yield* forest(ctx, player, animal);
    case 'swamp':   return yield* swamp(ctx, player, animal);
    case 'shortcut':return yield* shortcut(ctx, player, animal, field);
    case 'eagle':   return yield* eagle(ctx, player, animal, field);
    case 'fog':     return yield* fog(ctx, player, animal);
    case 'spring':
      ctx.log(`✨ ${player.name} trafia na magiczne źródło – dodatkowy ruch!`);
      return true;
    default:        return false;
  }
}

function* river(ctx, player, animal) {
  if (animal === 'swan') {
    ctx.log(`${player.emoji} ${player.name} – Łabędź leci ponad rzeką!`);
    return false;
  }
  if (animal === 'frog' || animal === 'wolf') {
    const check = ctx.roll(player);
    ctx.log(`${player.emoji} ${player.name} rzuca kostką na rzece: ${check}`);
    if (check >= 4) {
      ctx.log(`✅ Sukces! ${player.name} przepływa rzekę!`);
    } else {
      ctx.log(`💧 ${player.name} utknął na rzece – traci kolejkę.`);
      player.waitingOnRiver = true;
    }
    return false;
  }
  if (animal === 'fox') return yield* foxEscape(ctx, player);
  ctx.log(`💧 ${player.name} utknął na rzece – traci kolejkę.`);
  player.waitingOnRiver = true;
  return false;
}

function* forest(ctx, player, animal) {
  if (animal === 'fox') {
    ctx.log(`${player.emoji} ${player.name} – Lis nie traci się w lesie!`);
    return false;
  }
  if (animal === 'cat' || animal === 'cricket') {
    const check = ctx.roll(player);
    ctx.log(`${player.emoji} ${player.name} rzuca kostką w lesie: ${check}`);
    if (check >= 4) {
      ctx.log(animal === 'cat' ? '✅ Kot zwinnie omija gęsty las!' : '✅ Świerszcz przeskakuje przez las!');
      return false;
    }
  }
  ctx.log(`🌲 ${player.name} gubi się w lesie – traci kolejkę.`);
  player.skippingTurn = true;
  return false;
}

function* swamp(ctx, player, animal) {
  if (animal === 'swan') {
    ctx.log(`${player.emoji} ${player.name} – Łabędź unosi się ponad bagnem!`);
    return false;
  }
  if (animal === 'frog') {
    ctx.log(`${player.emoji} ${player.name} – Żaba kocha bagno! Dodatkowy ruch!`);
    return true;
  }
  if (animal === 'cricket') {
    const check = ctx.roll(player);
    ctx.log(`${player.emoji} ${player.name} rzuca kostką na bagnie: ${check}`);
    if (check >= 4) {
      ctx.log('✅ Świerszcz przeskakuje bagno!');
      return false;
    }
  }
  if (animal === 'fox') return yield* foxEscape(ctx, player);
  return yield* swampMove(ctx, player);
}

function* swampMove(ctx, player) {
  const roll = ctx.roll(player);
  ctx.log(`🌿 ${player.name} wpada w bagno! Rzut: ${roll} – cofa się o ${roll} pól.`);
  ctx.move(player, Math.max(START_FIELD, player.position - roll));
  return false;
}

function* shortcut(ctx, player, animal, field) {
  if (animal === 'cat') {
    const check = ctx.roll(player);
    ctx.log(`${player.emoji} ${player.name} rzuca kostką na skrócie: ${check}`);
    if (check >= 4) {
      const choice = yield {
        kind: 'answer',
        message: `🐱 Kot rzucił ${check}! Czy chcesz skorzystać ze skrótu → pole ${field.target}?`,
        options: ['Tak, skorzystaj!', 'Nie, zostań']
      };
      if (choice === 0) {
        ctx.log(`➡️ ${player.name} korzysta ze skrótu → pole ${field.target}!`);
        ctx.move(player, field.target);
      } else {
        ctx.log(`${player.emoji} ${player.name} rezygnuje ze skrótu.`);
      }
      return false;
    }
    ctx.log(`➡️ ${player.name} przenosi się na pole ${field.target}!`);
    ctx.move(player, field.target);
    return false;
  }
  if (animal === 'fox') return yield* foxEscape(ctx, player);
  ctx.log(`➡️ ${player.name} korzysta ze skrótu → pole ${field.target}!`);
  ctx.move(player, field.target);
  return false;
}

function* eagle(ctx, player, animal, field) {
  if (animal === 'donkey' || animal === 'cricket') {
    const who = animal === 'donkey' ? 'Osioł' : 'Świerszcz';
    ctx.log(`${player.emoji} ${player.name} – ${who} nie boi się orła!`);
    return false;
  }
  if (animal === 'wolf') {
    const check = ctx.roll(player);
    ctx.log(`${player.emoji} ${player.name} rzuca kostką na polu orła: ${check}`);
    if (check >= 4) {
      ctx.log('✅ Wilk odstraszy orła!');
      return false;
    }
  }
  if (animal === 'fox') return yield* foxEscape(ctx, player);
  ctx.log(`🦅 ${player.name} ucieka przed orłem → pole ${field.target}!`);
  ctx.move(player, field.target);
  return false;
}

function* fog(ctx, player, animal) {
  if (animal === 'fox') {
    ctx.log(`${player.emoji} ${player.name} – Lis widzi przez mgłę!`);
    return false;
  }
  if (animal === 'cat') {
    const check = ctx.roll(player);
    ctx.log(`${player.emoji} ${player.name} rzuca kostką w mgle: ${check}`);
    if (check >= 4) {
      ctx.log('✅ Kot czuje drogę przez mgłę!');
      return false;
    }
  }
  ctx.log(`☁️ ${player.name} gubi się w mgle – następna kolejka −3 od rzutu!`);
  player.fogActive = true;
  return false;
}

function* foxEscape(ctx, player) {
  const choice = yield {
    kind: 'answer',
    message: '🦊 Lis może spróbować ucieczki od efektu pola! Rzucić kostką? (6 = ignorujesz pole)',
    options: ['Rzuć!', 'Nie, przyjmij efekt']
  };

  if (choice === 0) {
    const check = ctx.roll(player);
    ctx.log(`🦊 ${player.name} rzuca na ucieczkę: ${check}`);
    if (check === 6) {
      ctx.log('✅ Lis ucieka! Ignoruje pole.');
      return false;
    }
    ctx.log('❌ Nie udało się uciec.');
  }

  return yield* applyField(ctx, player, true);
}
