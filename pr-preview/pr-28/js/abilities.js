// abilities.js – zdolności zwierząt przed i po ruchu; czysta logika, bez DOM

export function* preMoveAbility(ctx, player, raw, adjusted) {
  if (player.animalId === 'swan' && raw === 6 && !player.abilityUsed) {
    const choice = yield {
      kind: 'answer',
      message: `🦢 Łabędź wyrzucił 6! Czy chcesz przelecieć 9 pól zamiast ${adjusted}?`,
      options: ['Tak, leć 9 pól!', `Nie, idź ${adjusted} pól`]
    };
    if (choice === 0) {
      player.abilityUsed = true;
      ctx.log(`🦢 ${player.name} leci 9 pól!`);
      return 9;
    }
    return adjusted;
  }

  if (player.animalId === 'donkey' && raw === 6 && !player.abilityUsed) {
    player.abilityUsed = true;
    const bonus = ctx.roll(player);
    ctx.log(`🐴 ${player.name} wyrzucił 6 + bonus ${bonus} = ${raw + bonus} pól!`);
    return raw + bonus;
  }

  if (player.animalId === 'cricket' && raw === 1 && !player.abilityUsed) {
    const choice = yield {
      kind: 'answer',
      message: '🦗 Świerszcz wyrzucił 1! Ile pól chcesz się przesunąć?',
      options: ['1 pole', '2 pola', '3 pola']
    };
    player.abilityUsed = true;
    const steps = choice + 1;
    ctx.log(`🦗 ${player.name} wybrał przesunięcie o ${steps} pol(a).`);
    return steps;
  }

  if (player.animalId === 'frog') {
    const minVal = Math.max(1, adjusted - 1);
    if (minVal < adjusted) {
      const choice = yield {
        kind: 'answer',
        message: `🐸 Żaba rzuciła ${adjusted}. Czy chcesz odjąć 1 i przejść ${minVal} pól?`,
        options: [`Tak, ${minVal} pól`, `Nie, ${adjusted} pól`]
      };
      return choice === 0 ? minVal : adjusted;
    }
  }

  return adjusted;
}

export function* postMoveAbility(ctx, player, extraMove) {
  if (player.animalId === 'wolf' && !player.abilityUsed) {
    const ahead = ctx.state.players.filter(p =>
      p.id !== player.id &&
      !p.resigned &&
      p.position > player.position &&
      p.position - player.position <= 3
    );

    if (ahead.length > 0) {
      const target = ahead.reduce((a, b) => (a.position > b.position ? a : b));
      const dist = target.position - player.position;
      const fieldWord = dist === 1 ? 'pole' : 'pola';
      const choice = yield {
        kind: 'answer',
        message: `🐺 ${player.name}! ${target.emoji} ${target.name} jest tylko ${dist} ${fieldWord} przed Tobą. Dogonić?`,
        options: ['Doganiaj!', 'Nie']
      };
      if (choice === 0) {
        player.abilityUsed = true;
        ctx.log(`🐺 ${player.name} dogania ${target.name} na polu ${target.position}!`);
        ctx.move(player, target.position);
      }
    }
  }

  return extraMove;
}
