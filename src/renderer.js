export class Renderer {
  draw(ctx, game) {
    ctx.clearRect(0, 0, game.width, game.height);
    this.drawStage(ctx, game);

    for (const area of game.areaEffects) this.drawAreaEffect(ctx, area);
    for (const zone of game.threadZones || []) this.drawThreadZone(ctx, zone);
    for (const trap of game.needleTraps || []) this.drawNeedleTrap(ctx, trap);
    for (const spotlight of game.spotlights) this.drawSpotlight(ctx, spotlight);
    for (const drop of game.drops) drop.draw(ctx);
    for (const item of game.items) item.draw(ctx);
    for (const npc of game.npcs) npc.draw(ctx);
    for (const projectile of game.projectiles) projectile.draw(ctx);
    for (const projectile of game.enemyProjectiles) projectile.draw(ctx);
    for (const enemy of game.enemies) enemy.draw(ctx);
    game.player.draw(ctx);
    for (const effect of game.attackEffects) this.drawAttackEffect(ctx, effect);
    for (const effect of game.radialEffects) this.drawRadialEffect(ctx, effect);

    this.drawUi(ctx, game);
    this.drawItemPrompt(ctx, game);
    this.drawNpcPrompt(ctx, game);
    this.drawDialogue(ctx, game);
    this.drawUpgradeDialog(ctx, game);
    this.drawInventory(ctx, game);

    if (game.state === "title") this.drawOverlay(ctx, game, "인형회랑", "Enter 또는 클릭으로 시작");
    if (game.state === "paused") this.drawOverlay(ctx, game, "일시정지", "Esc로 돌아가기");
    if (game.state === "gameOver") this.drawOverlay(ctx, game, "게임 오버", "R 또는 클릭으로 다시 시작");
    if (game.state === "victory") this.drawOverlay(ctx, game, "승리", "막 오른 배우를 쓰러뜨렸다");
  }

  drawStage(ctx, game) {
    const bounds = game.roomBounds;
    ctx.fillStyle = "#090914";
    ctx.fillRect(0, 0, game.width, game.height);

    ctx.fillStyle = game.currentFloor === 2 ? "#171313" : "#15111f";
    ctx.fillRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);

    ctx.strokeStyle = game.currentFloor === 2 ? "rgba(143, 116, 88, 0.24)" : "rgba(128, 92, 120, 0.25)";
    ctx.lineWidth = 1;
    for (let y = bounds.top + 28; y < bounds.bottom; y += 38) {
      ctx.beginPath();
      ctx.moveTo(bounds.left, y);
      ctx.lineTo(bounds.right, y);
      ctx.stroke();
    }

    ctx.fillStyle = game.currentFloor === 2 ? "#211712" : "#2b1424";
    ctx.fillRect(0, 0, bounds.left, game.height);
    ctx.fillRect(bounds.right, 0, game.width - bounds.right, game.height);
    ctx.fillStyle = game.currentFloor === 2 ? "#251b14" : "#251225";
    ctx.fillRect(bounds.left, bounds.top - 24, bounds.right - bounds.left, 22);

    ctx.strokeStyle = game.currentFloor === 2 ? "#6f5a45" : "#70523b";
    ctx.lineWidth = 5;
    ctx.strokeRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
  }

  drawThreadZone(ctx, zone) {
    ctx.save();
    const pulse = Math.sin(zone.pulse || 0) * 0.08;
    ctx.fillStyle = `rgba(126, 240, 214, ${0.14 + pulse})`;
    ctx.strokeStyle = "rgba(126, 240, 214, 0.48)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(245, 239, 228, 0.2)";
    for (let index = 0; index < 3; index += 1) {
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, zone.radius * (0.45 + index * 0.18), 0.2 * index, Math.PI * 1.25 + index * 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawNeedleTrap(ctx, trap) {
    ctx.save();
    const armed = trap.timer > 0;
    ctx.strokeStyle = armed ? "rgba(245, 239, 228, 0.6)" : "rgba(255, 91, 109, 0.82)";
    ctx.fillStyle = armed ? "rgba(245, 239, 228, 0.08)" : "rgba(255, 91, 109, 0.24)";
    ctx.lineWidth = armed ? 2 : 4;
    ctx.beginPath();
    ctx.arc(trap.x, trap.y, trap.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(trap.x - trap.radius * 0.55, trap.y);
    ctx.lineTo(trap.x + trap.radius * 0.55, trap.y);
    ctx.moveTo(trap.x, trap.y - trap.radius * 0.55);
    ctx.lineTo(trap.x, trap.y + trap.radius * 0.55);
    ctx.stroke();
    ctx.restore();
  }

  drawAreaEffect(ctx, area) {
    ctx.save();
    ctx.fillStyle = area.color;
    ctx.strokeStyle = "rgba(255, 180, 80, 0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(area.x, area.y, area.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawSpotlight(ctx, spotlight) {
    ctx.save();
    const armed = spotlight.timer > 0;
    const warningTime = spotlight.warningTime || 0.9;
    const warningProgress = Math.max(0, Math.min(1, spotlight.timer / warningTime));
    const armedAlpha = spotlight.sweep ? 0.08 + (1 - warningProgress) * 0.1 : 0.1;
    ctx.strokeStyle = armed ? "rgba(255, 93, 105, 0.62)" : "rgba(255, 232, 160, 0.75)";
    ctx.fillStyle = armed ? `rgba(255, 93, 105, ${armedAlpha})` : "rgba(255, 232, 160, 0.22)";
    ctx.lineWidth = armed ? (spotlight.sweep ? 2.5 : 2) : 5;
    ctx.beginPath();
    ctx.arc(spotlight.x, spotlight.y, spotlight.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (armed) {
      ctx.strokeStyle = spotlight.sweep ? "rgba(255, 214, 125, 0.72)" : "rgba(255, 232, 160, 0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(spotlight.x, spotlight.y, spotlight.radius * (1 - warningProgress), 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawAttackEffect(ctx, effect) {
    ctx.save();
    const alpha = effect.timer / effect.maxTimer;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = effect.color;
    ctx.fillStyle = effect.color;
    ctx.lineWidth = 8;

    if (effect.type === "arc") {
      ctx.translate(effect.x, effect.y);
      ctx.rotate(effect.angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, effect.range, -effect.arc / 2, effect.arc / 2);
      ctx.closePath();
      ctx.fill();
    }

    if (effect.type === "line") {
      ctx.beginPath();
      ctx.moveTo(effect.x, effect.y);
      ctx.lineTo(effect.endX, effect.endY);
      ctx.stroke();
    }

    if (effect.type === "circle") {
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, effect.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (effect.type === "slashWindup" || effect.type === "slashTrail") {
      ctx.translate(effect.x, effect.y);
      ctx.rotate(effect.angle);
      ctx.lineCap = "round";
      ctx.fillStyle = "transparent";
      ctx.strokeStyle = effect.color;
      ctx.lineWidth = effect.type === "slashTrail" ? 7 : 3;
      for (let index = 0; index < 3; index += 1) {
        const offset = (index - 1) * 13;
        ctx.beginPath();
        ctx.arc(0, offset, effect.range - index * 12, -effect.arc / 2, effect.arc / 2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  drawRadialEffect(ctx, effect) {
    ctx.save();
    const progress = 1 - effect.timer / effect.maxTimer;
    ctx.strokeStyle = effect.color;
    ctx.globalAlpha = 1 - progress;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(effect.x, effect.y, effect.radius * progress, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawUi(ctx, game) {
    this.drawPanel(ctx, 18, 16, 236, 96, "rgba(8, 8, 18, 0.68)");
    ctx.fillStyle = "#f5efe4";
    ctx.font = "700 18px Pretendard, Segoe UI, sans-serif";
    ctx.fillText(`체력 ${Math.max(0, Math.ceil(game.player.hp))}/${game.player.maxHp}`, 36, 45);
    ctx.font = "500 13px Pretendard, Segoe UI, sans-serif";
    ctx.fillStyle = "#bdb2c8";
    ctx.fillText(`처치 ${game.player.killCount}`, 36, 69);
    ctx.fillStyle = "#d9b36b";
    ctx.fillText(`단추 ${game.player.coins}`, 36, 91);
    game.bagButtonRect = { x: 188, y: 67, width: 52, height: 24 };
    this.drawButton(ctx, game.bagButtonRect, "가방", false, "#40364a");

    const room = game.roomSystem.currentRoom;
    const roomTitle = room?.type === "boss" && game.enemies[0] ? game.enemies[0].name : room?.name || "";
    const title = `${game.roomSystem.getFloorName()} · ${roomTitle}`;
    const textWidth = ctx.measureText(title).width;
    const nextRoom = game.roomSystem.getNextRoom();
    const topPanelWidth = Math.max(320, Math.min(440, game.width - 360));
    this.drawPanel(ctx, game.width / 2 - topPanelWidth / 2, 16, topPanelWidth, 66, "rgba(8, 8, 18, 0.68)");
    ctx.fillStyle = "#f5efe4";
    ctx.font = "700 18px Pretendard, Segoe UI, sans-serif";
    ctx.fillText(title, game.width / 2 - textWidth / 2, 41);
    ctx.fillStyle = "#bdb2c8";
    ctx.font = "600 12px Pretendard, Segoe UI, sans-serif";
    const nextText = nextRoom ? `다음: ${game.roomSystem.getRoomTypeLabel(nextRoom.type)} · ${nextRoom.name}` : "다음: 없음";
    ctx.fillText(nextText, game.width / 2 - ctx.measureText(nextText).width / 2, 62);

    if (room?.type === "boss" && game.enemies[0]) {
      const boss = game.enemies[0];
      const width = Math.min(520, game.width - 120);
      const x = game.width / 2 - width / 2;
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.fillRect(x, 90, width, 12);
      ctx.fillStyle = boss.invulnerable ? "#d9b36b" : boss.enraged ? "#ff5b8a" : "#d94f63";
      ctx.fillRect(x, 90, width * Math.max(0, boss.hp / boss.maxHp), 12);
      if (boss.invulnerable || boss.enraged) {
        const label = boss.invulnerable ? "재봉합 중" : "강화";
        ctx.fillStyle = boss.invulnerable ? "#fff0bd" : "#ffd0df";
        ctx.font = "700 11px Pretendard, Segoe UI, sans-serif";
        ctx.fillText(label, x + width + 10, 101);
      }
    }

    this.drawWeapons(ctx, game);
    this.drawAcquiredItems(ctx, game);

    const activeWidth = 170;
    this.drawPanel(ctx, game.width - activeWidth - 18, game.height - 82, activeWidth, 56, "rgba(8, 8, 18, 0.68)");
    ctx.fillStyle = "#f5efe4";
    ctx.font = "700 14px Pretendard, Segoe UI, sans-serif";
    const activeName = game.player.activeItem?.name || "검은 커튼";
    ctx.fillText(`Q ${activeName}`, game.width - activeWidth, game.height - 52);
    ctx.fillStyle = "#bdb2c8";
    ctx.font = "500 12px Pretendard, Segoe UI, sans-serif";
    const cd = game.player.activeItemCooldown;
    ctx.fillText(cd > 0 ? `${cd.toFixed(1)}초` : "사용 가능", game.width - activeWidth, game.height - 33);

    if (game.message) {
      const messageWidth = Math.min(ctx.measureText(game.message).width + 48, game.width - 80);
      this.drawPanel(ctx, game.width / 2 - messageWidth / 2, game.height - 148, messageWidth, 40, "rgba(8, 8, 18, 0.62)");
      ctx.fillStyle = "#efe5cf";
      ctx.font = "600 14px Pretendard, Segoe UI, sans-serif";
      ctx.fillText(game.message, game.width / 2 - ctx.measureText(game.message).width / 2, game.height - 123);
    }

    this.drawWeaponTooltip(ctx, game);
  }

  drawWeapons(ctx, game) {
    const slotWidth = Math.min(178, (game.width - 72) / 4);
    const totalWidth = slotWidth * 4 + 24;
    const startX = game.width / 2 - totalWidth / 2;
    const y = game.height - 82;
    game.weaponSlotRects = [];

    for (let index = 0; index < game.player.weaponSlots.length; index += 1) {
      const weapon = game.player.weaponSlots[index];
      const x = startX + index * (slotWidth + 8);
      const selected = index === game.player.currentWeaponIndex;
      game.weaponSlotRects.push({ x, y, width: slotWidth, height: 56, weapon });
      this.drawPanel(ctx, x, y, slotWidth, 56, selected ? "rgba(80, 65, 93, 0.88)" : "rgba(8, 8, 18, 0.68)");
      ctx.strokeStyle = selected ? "#d9b36b" : "rgba(255, 255, 255, 0.12)";
      ctx.strokeRect(x, y, slotWidth, 56);
      ctx.fillStyle = selected ? "#fff4cf" : "#dfd5c8";
      ctx.font = "700 13px Pretendard, Segoe UI, sans-serif";
      ctx.fillText(weapon ? `${index + 1} ${weapon.name}` : `${index + 1} 빈 슬롯`, x + 10, y + 24);
      ctx.fillStyle = "#a99cb6";
      ctx.font = "500 11px Pretendard, Segoe UI, sans-serif";
      if (weapon) {
        const cooldown = game.weaponSystem.getSkillCooldown(weapon);
        ctx.fillText(cooldown > 0 ? `${weapon.skill.name} ${cooldown.toFixed(1)}` : weapon.skill.name, x + 10, y + 43);
      } else {
        ctx.fillText("무기 없음", x + 10, y + 43);
      }
    }
  }

  drawAcquiredItems(ctx, game) {
    if (!game.acquiredItems?.length || game.width < 860) return;

    const width = 236;
    const x = game.width - width - 18;
    const y = 16;
    const rowHeight = 34;
    const visibleItems = game.acquiredItems.slice(0, 5);
    const height = 34 + visibleItems.length * rowHeight;

    this.drawPanel(ctx, x, y, width, height, "rgba(8, 8, 18, 0.68)");
    ctx.fillStyle = "#f5efe4";
    ctx.font = "800 13px Pretendard, Segoe UI, sans-serif";
    ctx.fillText("획득한 물건", x + 14, y + 22);

    for (let index = 0; index < visibleItems.length; index += 1) {
      const item = visibleItems[index];
      const rowY = y + 42 + index * rowHeight;
      ctx.fillStyle = this.getItemTypeColor(item.type);
      ctx.beginPath();
      ctx.arc(x + 17, rowY - 4, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = index === 0 ? "#fff4cf" : "#dfd5c8";
      this.setFittingFont(ctx, item.name, width - 44, 12, 10, "700");
      ctx.fillText(item.name, x + 30, rowY);

      ctx.fillStyle = "#9f93aa";
      this.setFittingFont(ctx, item.description || "", width - 44, 10, 9, "500");
      ctx.fillText(item.description || "", x + 30, rowY + 14);
    }
  }

  drawWeaponTooltip(ctx, game) {
    if (!game.weaponSlotRects?.length || game.activeDialogue) return;

    const hovered = game.weaponSlotRects.find((slot) => {
      return (
        slot.weapon &&
        game.input.mouse.x >= slot.x &&
        game.input.mouse.x <= slot.x + slot.width &&
        game.input.mouse.y >= slot.y &&
        game.input.mouse.y <= slot.y + slot.height
      );
    });
    if (!hovered) return;

    const weapon = hovered.weapon;
    const width = Math.min(360, game.width - 80);
    const x = Math.max(40, Math.min(game.width - width - 40, hovered.x + hovered.width / 2 - width / 2));
    const y = Math.max(96, hovered.y - 214);
    const lines = this.getWeaponTooltipLines(weapon);
    const height = 58 + lines.length * 17;

    this.drawPanel(ctx, x, y, width, height, "rgba(8, 8, 18, 0.92)");
    ctx.strokeStyle = weapon.upgraded ? "rgba(255, 122, 165, 0.62)" : "rgba(217, 179, 107, 0.5)";
    ctx.strokeRect(x, y, width, height);

    ctx.fillStyle = weapon.upgraded ? "#ffd0df" : "#fff4cf";
    ctx.font = "800 16px Pretendard, Segoe UI, sans-serif";
    ctx.fillText(weapon.upgraded ? `${weapon.name} · 강화됨` : weapon.name, x + 18, y + 27);

    ctx.fillStyle = "#bdb2c8";
    ctx.font = "600 11px Pretendard, Segoe UI, sans-serif";
    ctx.fillText(this.getWeaponTypeLabel(weapon.type), x + 18, y + 45);

    let cursorY = y + 68;
    for (const line of lines) {
      ctx.fillStyle = line.strong ? "#f5efe4" : "#d8d0bf";
      this.setFittingFont(ctx, line.text, width - 36, line.strong ? 12 : 11, 9, line.strong ? "700" : "500");
      ctx.fillText(line.text, x + 18, cursorY);
      cursorY += 17;
    }
  }

  getWeaponTooltipLines(weapon) {
    const statusLabel = this.getStatusLabel(weapon.statusEffect);
    const range = weapon.range ?? weapon.projectileRange ?? "-";
    const lines = [
      { text: weapon.description || "설명이 없는 무기다." },
      { text: `기본 공격: 피해 ${weapon.damage} / 쿨 ${weapon.cooldown.toFixed(2)}초 / 사거리 ${range}`, strong: true }
    ];

    if (statusLabel) {
      lines.push({ text: `기본 효과: ${statusLabel}` });
    }

    lines.push({ text: `무기 스킬: ${weapon.skill.name} / 쿨 ${weapon.skill.cooldown}초`, strong: true });
    lines.push({ text: weapon.skill.description || this.getSkillSummary(weapon) });
    const skillNumbers = this.getSkillNumbers(weapon);
    if (skillNumbers) lines.push({ text: skillNumbers });
    return lines;
  }

  getSkillNumbers(weapon) {
    if (weapon.id === "thread_knife") {
      return `스킬 수치: 피해 ${weapon.skill.damage} / 사거리 ${weapon.skill.range}`;
    }
    if (weapon.id === "thread_bow") {
      return `스킬 수치: 피해 ${weapon.skill.damage} / 속박 ${weapon.skill.bindDuration}초 / 폭발 반경 ${weapon.skill.bindRadius}`;
    }
    if (weapon.id === "wax_staff") {
      return `스킬 수치: 초당 ${weapon.skill.damagePerSecond} / 지속 ${weapon.skill.duration}초 / 반경 ${weapon.skill.radius}`;
    }
    if (weapon.id === "puppeteer_scissors") {
      return `스킬 수치: 처형 ${Math.round(weapon.skill.executeThreshold * 100)}% / 보스 피해 ${weapon.skill.bossDamage}`;
    }
    if (weapon.id === "rusty_cutting_knife") {
      return `스킬 수치: 피해 ${weapon.skill.damage} / 사거리 ${weapon.skill.range}`;
    }
    if (weapon.id === "needle_gun") {
      return `스킬 수치: 바늘 ${weapon.skill.count}개 / 개당 피해 ${weapon.skill.damage}`;
    }
    if (weapon.id === "thread_saw") {
      return `스킬 수치: 피해 ${weapon.skill.damage} / 둔화 ${weapon.skill.slowDuration}초`;
    }
    if (weapon.id === "large_rusty_needle") {
      return `스킬 수치: 피해 ${weapon.skill.damage} / 돌진 ${weapon.skill.range}`;
    }
    if (weapon.id === "sewing_handle") {
      return `스킬 수치: ${weapon.skill.hits}연타 / 개당 피해 ${weapon.skill.damage}`;
    }
    return "";
  }

  getSkillSummary(weapon) {
    if (weapon.id === "thread_knife") return "조준 방향의 선상 적을 베어 피해와 출혈을 준다.";
    if (weapon.id === "thread_bow") return "화살이 사라질 때 주변 적을 속박한다.";
    if (weapon.id === "wax_staff") return "투사체가 터진 위치에 화염 장판을 만든다.";
    if (weapon.id === "puppeteer_scissors") return "체력이 낮은 적을 처형하고 보스에게 큰 피해를 준다.";
    return "";
  }

  getWeaponTypeLabel(type) {
    const labels = {
      melee: "빠른 근접 무기",
      projectile: "원거리 무기",
      magic: "마법 투사체 무기",
      heavy_melee: "강한 근접 무기"
    };
    return labels[type] || "무기";
  }

  getStatusLabel(statusEffect) {
    const labels = {
      bleed: "출혈",
      burn: "화상",
      bind: "속박",
      armor_break: "방어력 감소"
    };
    return labels[statusEffect] || "";
  }

  getItemTypeColor(type) {
    if (type === "weapon") return "#7ef0d6";
    if (type === "heal") return "#ff7080";
    if (type === "active") return "#9edaff";
    if (type === "double_edge" || type === "curse_growth") return "#b47cff";
    if (type === "passive") return "#7ef0d6";
    return "#d9b36b";
  }

  drawItemPrompt(ctx, game) {
    const item = game.nearbyItem;
    if (!item || item.isDead) return;

    const title = item.item.name;
    const description = item.item.description;
    const width = Math.min(Math.max(ctx.measureText(description).width + 56, 260), game.width - 80);
    const height = 82;
    const x = Math.max(40, Math.min(game.width - width - 40, item.x - width / 2));
    const y = Math.max(96, item.y - 118);

    this.drawPanel(ctx, x, y, width, height, "rgba(8, 8, 18, 0.82)");
    ctx.strokeStyle = "rgba(126, 240, 214, 0.42)";
    ctx.strokeRect(x, y, width, height);
    ctx.fillStyle = "#fff4cf";
    ctx.font = "700 16px Pretendard, Segoe UI, sans-serif";
    ctx.fillText(title, x + 18, y + 28);
    ctx.fillStyle = "#d8d0bf";
    this.setFittingFont(ctx, item.price > 0 ? `${description} / 단추 ${item.price}` : description, width - 36, 13, 10, "500");
    ctx.fillText(item.price > 0 ? `${description} / 단추 ${item.price}` : description, x + 18, y + 50);
    ctx.fillStyle = "#7ef0d6";
    ctx.font = "700 12px Pretendard, Segoe UI, sans-serif";
    ctx.fillText(item.price > 0 ? "R 구매" : "R 획득", x + 18, y + 68);
  }

  drawNpcPrompt(ctx, game) {
    const npc = game.nearbyNpc;
    if (!npc || !npc.active || game.activeDialogue) return;

    const width = Math.min(Math.max(ctx.measureText(npc.name).width + 72, 220), game.width - 80);
    const height = 64;
    const x = Math.max(40, Math.min(game.width - width - 40, npc.x - width / 2));
    const y = Math.max(96, npc.y - 102);

    this.drawPanel(ctx, x, y, width, height, "rgba(8, 8, 18, 0.82)");
    ctx.strokeStyle = "rgba(217, 179, 107, 0.46)";
    ctx.strokeRect(x, y, width, height);
    ctx.fillStyle = "#fff4cf";
    ctx.font = "700 15px Pretendard, Segoe UI, sans-serif";
    ctx.fillText(npc.name, x + 18, y + 26);
    ctx.fillStyle = "#d9b36b";
    ctx.font = "700 12px Pretendard, Segoe UI, sans-serif";
    ctx.fillText(npc.prompt || "F 대화", x + 18, y + 48);
  }

  drawDialogue(ctx, game) {
    const dialogue = game.activeDialogue;
    if (!dialogue) return;

    const width = Math.min(760, game.width - 80);
    const choiceHeight = 38;
    const choicesReady = (dialogue.lineIndex ?? 0) >= dialogue.lines.length - 1;
    const height = choicesReady ? 154 + dialogue.choices.length * (choiceHeight + 8) : 154;
    const x = game.width / 2 - width / 2;
    const y = Math.max(96, game.height - height - 108);
    dialogue.choiceRects = [];

    ctx.save();
    ctx.fillStyle = "rgba(5, 5, 12, 0.44)";
    ctx.fillRect(0, 0, game.width, game.height);
    this.drawPanel(ctx, x, y, width, height, "rgba(8, 8, 18, 0.9)");
    ctx.strokeStyle = "rgba(217, 179, 107, 0.5)";
    ctx.strokeRect(x, y, width, height);

    ctx.fillStyle = "#fff4cf";
    ctx.font = "800 18px Pretendard, Segoe UI, sans-serif";
    ctx.fillText(dialogue.speaker, x + 22, y + 32);

    ctx.fillStyle = "#e7dccb";
    const line = dialogue.lines[dialogue.lineIndex ?? 0] || "";
    this.setFittingFont(ctx, line, width - 48, 16, 10, "600");
    ctx.fillText(line, x + 24, y + 72);

    if (choicesReady) {
      let cursorY = y + 100;
      for (let index = 0; index < dialogue.choices.length; index += 1) {
        const choice = dialogue.choices[index];
        const rect = {
          x: x + 22,
          y: cursorY,
          width: width - 44,
          height: choiceHeight
        };
        dialogue.choiceRects.push(rect);

        ctx.fillStyle = choice.disabled ? "rgba(63, 56, 72, 0.78)" : "rgba(39, 33, 50, 0.9)";
        ctx.strokeStyle = choice.disabled ? "rgba(113, 104, 122, 0.55)" : "rgba(217, 179, 107, 0.58)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(rect.x, rect.y, rect.width, rect.height, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = choice.disabled ? "#71687a" : "#fff4cf";
        this.setFittingFont(ctx, choice.text, rect.width - 26, 13, 10, "700");
        ctx.fillText(choice.text, rect.x + 13, rect.y + 24);
        cursorY += choiceHeight + 8;
      }
    }

    ctx.fillStyle = "#8f849c";
    ctx.font = "500 11px Pretendard, Segoe UI, sans-serif";
    const helpText = choicesReady ? "클릭으로 선택 · Esc 닫기" : "Z 다음 · Esc 닫기";
    ctx.fillText(helpText, x + width - ctx.measureText(helpText).width - 22, y + height - 16);
    ctx.restore();
  }

  drawUpgradeDialog(ctx, game) {
    const dialog = game.activeUpgradeDialog;
    if (!dialog) return;

    const width = Math.min(820, game.width - 80);
    const x = game.width / 2 - width / 2;
    const y = Math.max(74, game.height / 2 - 260);
    const buttonWidth = 128;
    const buttonHeight = 42;
    const rows = this.getUpgradeRows(dialog.weapon, dialog.preview);
    const height = Math.min(game.height - 110, 252 + rows.length * 24);

    ctx.save();
    ctx.fillStyle = "rgba(5, 5, 12, 0.58)";
    ctx.fillRect(0, 0, game.width, game.height);
    this.drawPanel(ctx, x, y, width, height, "rgba(8, 8, 18, 0.94)");
    ctx.strokeStyle = "rgba(217, 179, 107, 0.58)";
    ctx.strokeRect(x, y, width, height);

    ctx.fillStyle = "#fff4cf";
    ctx.font = "800 20px Pretendard, Segoe UI, sans-serif";
    ctx.fillText("무기 강화", x + 24, y + 34);

    ctx.fillStyle = "#d9b36b";
    ctx.font = "700 13px Pretendard, Segoe UI, sans-serif";
    ctx.fillText(`필요 단추 ${dialog.cost} / 보유 단추 ${game.player.coins}`, x + width - 210, y + 34);

    this.drawUpgradeWeaponPanel(ctx, dialog.weapon, x + 24, y + 62, width / 2 - 42, "현재 무기");
    ctx.fillStyle = "#d9b36b";
    ctx.font = "900 24px Pretendard, Segoe UI, sans-serif";
    ctx.fillText("->", x + width / 2 - 12, y + 118);
    this.drawUpgradeWeaponPanel(ctx, dialog.preview, x + width / 2 + 18, y + 62, width / 2 - 42, "강화 후");

    let rowY = y + 178;
    ctx.fillStyle = "#bdb2c8";
    ctx.font = "700 12px Pretendard, Segoe UI, sans-serif";
    ctx.fillText("변경 내용", x + 24, rowY);
    rowY += 22;

    for (const row of rows) {
      if (rowY > y + height - 76) break;
      ctx.fillStyle = "#d8d0bf";
      ctx.font = "600 12px Pretendard, Segoe UI, sans-serif";
      ctx.fillText(row.label, x + 32, rowY);
      ctx.fillStyle = "#9f93aa";
      ctx.fillText(row.before, x + 170, rowY);
      ctx.fillStyle = "#d9b36b";
      ctx.fillText("->", x + 250, rowY);
      ctx.fillStyle = "#fff4cf";
      ctx.fillText(row.after, x + 286, rowY);
      rowY += 24;
    }

    ctx.fillStyle = "#9f93aa";
    ctx.font = "500 11px Pretendard, Segoe UI, sans-serif";
    const line = dialog.upgrade.blacksmithLine;
    this.setFittingFont(ctx, line, width - 48, 12, 10, "500");
    ctx.fillText(line, x + 24, y + height - 62);

    const cancelRect = {
      x: x + width - buttonWidth * 2 - 44,
      y: y + height - 52,
      width: buttonWidth,
      height: buttonHeight
    };
    const confirmRect = {
      x: x + width - buttonWidth - 24,
      y: y + height - 52,
      width: buttonWidth,
      height: buttonHeight
    };
    dialog.cancelRect = cancelRect;
    dialog.confirmRect = confirmRect;
    dialog.confirmDisabled = dialog.weapon.upgraded || game.player.coins < dialog.cost;

    this.drawButton(ctx, cancelRect, "취소", false, "#40364a");
    this.drawButton(ctx, confirmRect, "결정", dialog.confirmDisabled, "#80515d");
    ctx.restore();
  }

  drawInventory(ctx, game) {
    if (!game.inventoryOpen) return;

    const items = game.acquiredItems || [];
    const width = Math.min(920, game.width - 72);
    const height = Math.min(600, game.height - 86);
    const x = game.width / 2 - width / 2;
    const y = game.height / 2 - height / 2;
    const closeRect = { x: x + width - 98, y: y + 20, width: 74, height: 32 };
    game.bagCloseRect = closeRect;

    ctx.save();
    ctx.fillStyle = "rgba(5, 5, 12, 0.62)";
    ctx.fillRect(0, 0, game.width, game.height);
    this.drawPanel(ctx, x, y, width, height, "rgba(8, 8, 18, 0.94)");
    ctx.strokeStyle = "rgba(217, 179, 107, 0.58)";
    ctx.strokeRect(x, y, width, height);

    ctx.fillStyle = "#fff4cf";
    ctx.font = "900 22px Pretendard, Segoe UI, sans-serif";
    ctx.fillText("가방", x + 26, y + 42);
    ctx.fillStyle = "#bdb2c8";
    ctx.font = "600 12px Pretendard, Segoe UI, sans-serif";
    ctx.fillText(`획득한 물건 ${items.length}개`, x + 26, y + 62);
    this.drawButton(ctx, closeRect, "닫기", false, "#40364a");

    if (items.length === 0) {
      ctx.fillStyle = "#8f849c";
      ctx.font = "700 15px Pretendard, Segoe UI, sans-serif";
      ctx.fillText("아직 획득한 아이템이 없다.", x + 26, y + 112);
      ctx.restore();
      return;
    }

    const columns = width > 820 ? 2 : 1;
    const gap = 16;
    const contentTop = y + 86;
    const contentHeight = height - 112;
    const columnWidth = (width - 52 - gap * (columns - 1)) / columns;
    const rowsPerColumn = Math.ceil(items.length / columns);
    const rowHeight = Math.max(34, Math.min(58, Math.floor(contentHeight / rowsPerColumn)));

    for (let index = 0; index < items.length; index += 1) {
      const column = Math.floor(index / rowsPerColumn);
      const row = index % rowsPerColumn;
      const rowX = x + 26 + column * (columnWidth + gap);
      const rowY = contentTop + row * rowHeight;
      const item = items[index];

      if (rowY + rowHeight > y + height - 18) continue;

      ctx.fillStyle = index === 0 ? "rgba(64, 54, 74, 0.74)" : "rgba(23, 18, 32, 0.58)";
      ctx.beginPath();
      ctx.roundRect(rowX, rowY, columnWidth, rowHeight - 6, 6);
      ctx.fill();

      ctx.fillStyle = this.getItemTypeColor(item.type);
      ctx.beginPath();
      ctx.arc(rowX + 15, rowY + 18, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#fff4cf";
      this.setFittingFont(ctx, item.name, columnWidth - 42, 13, 10, "800");
      ctx.fillText(item.name, rowX + 30, rowY + 18);
      ctx.fillStyle = "#bdb2c8";
      this.setFittingFont(ctx, item.description || "", columnWidth - 42, 11, 9, "500");
      ctx.fillText(item.description || "", rowX + 30, rowY + 36);
    }

    ctx.restore();
  }

  drawUpgradeWeaponPanel(ctx, weapon, x, y, width, label) {
    this.drawPanel(ctx, x, y, width, 94, "rgba(23, 18, 32, 0.86)");
    ctx.strokeStyle = weapon.upgraded ? "rgba(255, 122, 165, 0.48)" : "rgba(255, 255, 255, 0.12)";
    ctx.strokeRect(x, y, width, 94);
    ctx.fillStyle = "#8f849c";
    ctx.font = "700 11px Pretendard, Segoe UI, sans-serif";
    ctx.fillText(label, x + 14, y + 20);
    ctx.fillStyle = weapon.upgraded ? "#ffd0df" : "#fff4cf";
    ctx.font = "800 17px Pretendard, Segoe UI, sans-serif";
    ctx.fillText(weapon.name, x + 14, y + 44);
    ctx.fillStyle = "#bdb2c8";
    ctx.font = "600 11px Pretendard, Segoe UI, sans-serif";
    ctx.fillText(this.getWeaponTypeLabel(weapon.type), x + 14, y + 62);
    this.setFittingFont(ctx, weapon.description || "", width - 28, 10, 9, "500");
    ctx.fillStyle = "#91879d";
    ctx.fillText(weapon.description || "", x + 14, y + 80);
  }

  drawButton(ctx, rect, text, disabled, color) {
    ctx.fillStyle = disabled ? "rgba(63, 56, 72, 0.8)" : color;
    ctx.strokeStyle = disabled ? "rgba(113, 104, 122, 0.55)" : "rgba(217, 179, 107, 0.62)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.width, rect.height, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = disabled ? "#71687a" : "#fff4cf";
    ctx.font = "800 14px Pretendard, Segoe UI, sans-serif";
    ctx.fillText(text, rect.x + rect.width / 2 - ctx.measureText(text).width / 2, rect.y + rect.height / 2 + 5);
  }

  getUpgradeRows(before, after) {
    const rows = [];
    const add = (label, beforeValue, afterValue, formatter = (value) => value) => {
      if (beforeValue === undefined || afterValue === undefined || beforeValue === afterValue) return;
      rows.push({
        label,
        before: String(formatter(beforeValue)),
        after: String(formatter(afterValue))
      });
    };
    const percent = (value) => `${Math.round(value * 100)}%`;
    const seconds = (value) => `${value}초`;

    add("공격력", before.damage, after.damage);
    add("공격 쿨타임", before.cooldown, after.cooldown, seconds);
    add("공격 범위", before.range, after.range);
    add("투사체 속도", before.projectileSpeed, after.projectileSpeed);
    add("투사체 사거리", before.projectileRange, after.projectileRange);
    add("스킬 피해", before.skill.damage, after.skill.damage);
    add("스킬 사거리", before.skill.range, after.skill.range);
    add("속박 시간", before.skill.bindDuration, after.skill.bindDuration, seconds);
    add("속박 폭발 반경", before.skill.bindRadius, after.skill.bindRadius);
    add("장판 반경", before.skill.radius, after.skill.radius);
    add("장판 지속", before.skill.duration, after.skill.duration, seconds);
    add("처형 기준", before.skill.executeThreshold, after.skill.executeThreshold, percent);
    add("보스 피해", before.skill.bossDamage, after.skill.bossDamage);
    if (rows.length === 0) rows.push({ label: "변경", before: before.name, after: after.name });
    return rows;
  }

  setFittingFont(ctx, text, maxWidth, size, minSize, weight) {
    let fontSize = size;
    do {
      ctx.font = `${weight} ${fontSize}px Pretendard, Segoe UI, sans-serif`;
      if (ctx.measureText(text).width <= maxWidth || fontSize <= minSize) return;
      fontSize -= 1;
    } while (fontSize >= minSize);
  }

  drawPanel(ctx, x, y, width, height, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 8);
    ctx.fill();
    ctx.restore();
  }

  drawOverlay(ctx, game, title, subtitle) {
    ctx.save();
    ctx.fillStyle = "rgba(5, 5, 12, 0.72)";
    ctx.fillRect(0, 0, game.width, game.height);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f5efe4";
    ctx.font = "800 56px Pretendard, Segoe UI, sans-serif";
    ctx.fillText(title, game.width / 2, game.height / 2 - 20);
    ctx.fillStyle = "#d9b36b";
    ctx.font = "600 18px Pretendard, Segoe UI, sans-serif";
    ctx.fillText(subtitle, game.width / 2, game.height / 2 + 28);
    ctx.restore();
  }
}
