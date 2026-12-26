import { createParentalGate } from '../core/engine';
import { GAMES } from '../core/registry';
import {
  addParentReward,
  grantBonusStars,
  markClaimGiven,
  refundClaim,
  removeParentReward,
} from '../core/rewards';
import {
  createDefaultState,
  exportStateJson,
  importStateJson,
} from '../core/storage';
import type { DifficultyLevel, SaveState } from '../core/types';

export interface ParentViewCallbacks {
  getState: () => SaveState;
  updateState: (next: SaveState) => void;
  showToast: (message: string) => void;
  onExitHome: () => void;
}

export function mountParentView(
  container: HTMLElement,
  callbacks: ParentViewCallbacks,
): void {
  let unlocked = false;
  let gate = createParentalGate();

  function render(): void {
    const panel = document.createElement('section');
    panel.className = 'panel';

    const head = document.createElement('div');
    head.className = 'panel-head';
    head.innerHTML = '<h2>👨‍👩‍👧 Grown-up Corner</h2>';
    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'secondary-btn';
    backBtn.textContent = '← Home';
    backBtn.addEventListener('click', callbacks.onExitHome);
    head.appendChild(backBtn);
    panel.appendChild(head);

    if (!unlocked) {
      renderGate(panel);
    } else {
      renderDashboard(panel);
    }

    container.innerHTML = '';
    container.appendChild(panel);
  }

  function renderGate(panel: HTMLElement): void {
    const box = document.createElement('div');
    box.className = 'gate-box';
    box.innerHTML = `
      <div style="font-size:44px">🔐</div>
      <h3 style="margin:8px 0 4px;color:#513fa1">Quick Grown-up Check</h3>
      <p style="margin:0;color:#736a99;font-size:14px">Solve this quick sum to open settings and reward approvals.</p>
      <div class="gate-question">${gate.a} + ${gate.b} = ?</div>
    `;

    const input = document.createElement('input');
    input.type = 'number';
    input.inputMode = 'numeric';
    input.placeholder = 'Enter answer';
    input.style.cssText =
      'width:150px;text-align:center;font-size:20px;font-weight:900;padding:10px;border-radius:14px;border:2px solid #cfc4f0;margin-bottom:12px;';

    const err = document.createElement('div');
    err.style.cssText = 'min-height:20px;color:#c9426e;font-weight:800;font-size:13px;margin-bottom:8px;';

    const submit = document.createElement('button');
    submit.type = 'button';
    submit.className = 'primary-btn';
    submit.textContent = 'Unlock';

    const verify = () => {
      if (Number(input.value) === gate.answer) {
        unlocked = true;
        render();
      } else {
        err.textContent = 'Not quite — try again!';
        gate = createParentalGate();
        box.querySelector('.gate-question')!.textContent = `${gate.a} + ${gate.b} = ?`;
        input.value = '';
      }
    };

    submit.addEventListener('click', verify);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') verify();
    });

    box.append(input, err, document.createElement('br'), submit);
    panel.appendChild(box);
  }

  function renderDashboard(panel: HTMLElement): void {
    const state = callbacks.getState();

    // 1. Settings
    const settingsSec = document.createElement('div');
    settingsSec.className = 'parent-section';
    settingsSec.innerHTML = '<h3>⚙️ Learning Settings</h3>';

    const formGrid = document.createElement('div');
    formGrid.className = 'form-grid';

    const nameField = createField('Child Name', 'text', state.settings.childName);
    const diffSelect = document.createElement('select');
    [
      { val: 1, label: 'Starter (Ages 3–4)' },
      { val: 2, label: 'Explorer (Ages 4–5)' },
      { val: 3, label: 'Superstar (Ages 5–7)' },
    ].forEach((opt) => {
      const o = document.createElement('option');
      o.value = String(opt.val);
      o.textContent = opt.label;
      o.selected = state.settings.difficulty === opt.val;
      diffSelect.appendChild(o);
    });
    const diffWrap = wrapField('Difficulty Level', diffSelect);

    const maxNumSelect = document.createElement('select');
    [5, 10, 20, 30].forEach((n) => {
      const o = document.createElement('option');
      o.value = String(n);
      o.textContent = `1 to ${n}`;
      o.selected = state.settings.maxNumber === n;
      maxNumSelect.appendChild(o);
    });
    const maxNumWrap = wrapField('Number Range', maxNumSelect);

    const qprSelect = document.createElement('select');
    [5, 10, 15].forEach((n) => {
      const o = document.createElement('option');
      o.value = String(n);
      o.textContent = `${n} questions per round`;
      o.selected = state.settings.questionsPerRound === n;
      qprSelect.appendChild(o);
    });
    const qprWrap = wrapField('Round Length', qprSelect);

    const langSelect = document.createElement('select');
    [
      { val: 'en-IN', label: 'English (India)' },
      { val: 'en-US', label: 'English (US)' },
      { val: 'en-GB', label: 'English (UK)' },
    ].forEach((l) => {
      const o = document.createElement('option');
      o.value = l.val;
      o.textContent = l.label;
      o.selected = state.settings.voiceLang === l.val;
      langSelect.appendChild(o);
    });
    const langWrap = wrapField('Voice Accent', langSelect);

    formGrid.append(nameField.wrap, diffWrap, maxNumWrap, qprWrap, langWrap);

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'primary-btn';
    saveBtn.textContent = 'Save Settings';
    saveBtn.addEventListener('click', () => {
      const current = callbacks.getState();
      callbacks.updateState({
        ...current,
        settings: {
          ...current.settings,
          childName: nameField.input.value.trim().slice(0, 24) || 'Little Explorer',
          difficulty: Number(diffSelect.value) as DifficultyLevel,
          maxNumber: Number(maxNumSelect.value),
          questionsPerRound: Number(qprSelect.value),
          voiceLang: langSelect.value,
        },
      });
      callbacks.showToast('✅ Settings saved!');
      render();
    });

    settingsSec.append(formGrid, saveBtn);

    // 2. Pending claims
    const claimsSec = document.createElement('div');
    claimsSec.className = 'parent-section';
    claimsSec.innerHTML = '<h3>🎟️ Reward Claim Approvals</h3>';
    const pending = state.claims.filter((c) => c.status === 'pending');

    if (pending.length === 0) {
      claimsSec.innerHTML += '<p style="margin:0;color:#736a99;font-size:14px">No pending reward tickets right now.</p>';
    } else {
      const list = document.createElement('div');
      list.className = 'claims-list';
      pending.forEach((claim) => {
        const row = document.createElement('div');
        row.className = 'claim-row';

        const info = document.createElement('span');
        info.innerHTML = `<strong>${claim.emoji} ${claim.title}</strong> · ⭐ ${claim.cost}`;

        const btns = document.createElement('div');
        btns.style.display = 'flex';
        btns.style.gap = '6px';

        const approve = document.createElement('button');
        approve.type = 'button';
        approve.className = 'secondary-btn';
        approve.style.background = '#d8fced';
        approve.style.color = '#177553';
        approve.textContent = '✅ Mark Given';
        approve.addEventListener('click', () => {
          callbacks.updateState(markClaimGiven(callbacks.getState(), claim.id));
          callbacks.showToast(`Marked "${claim.title}" as given!`);
          render();
        });

        const refund = document.createElement('button');
        refund.type = 'button';
        refund.className = 'danger-btn';
        refund.textContent = 'Refund';
        refund.addEventListener('click', () => {
          callbacks.updateState(refundClaim(callbacks.getState(), claim.id));
          callbacks.showToast(`Refunded ${claim.cost} stars.`);
          render();
        });

        btns.append(approve, refund);
        row.append(info, btns);
        list.appendChild(row);
      });
      claimsSec.appendChild(list);
    }

    // 3. Manage real-life rewards + bonus stars
    const rewardsSec = document.createElement('div');
    rewardsSec.className = 'parent-section';
    rewardsSec.innerHTML = '<h3>🎁 Custom Real-Life Rewards</h3>';

    const list = document.createElement('div');
    list.className = 'claims-list';
    state.parentRewards.forEach((r) => {
      const row = document.createElement('div');
      row.className = 'claim-row';
      row.innerHTML = `<span><strong>${r.emoji} ${r.title}</strong> · ⭐ ${r.cost} stars</span>`;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'danger-btn';
      del.textContent = 'Remove';
      del.addEventListener('click', () => {
        callbacks.updateState(removeParentReward(callbacks.getState(), r.id));
        render();
      });
      row.appendChild(del);
      list.appendChild(row);
    });

    const addForm = document.createElement('form');
    addForm.className = 'add-reward-form';
    const emojiIn = document.createElement('input');
    emojiIn.placeholder = '🎁';
    emojiIn.value = '🎁';
    emojiIn.maxLength = 4;
    const titleIn = document.createElement('input');
    titleIn.placeholder = 'e.g. Trip to ice cream shop';
    titleIn.required = true;
    const costIn = document.createElement('input');
    costIn.type = 'number';
    costIn.min = '1';
    costIn.max = '500';
    costIn.value = '20';
    const addBtn = document.createElement('button');
    addBtn.type = 'submit';
    addBtn.className = 'secondary-btn';
    addBtn.textContent = '+ Add';

    addForm.append(emojiIn, titleIn, costIn, addBtn);
    addForm.addEventListener('submit', (e) => {
      e.preventDefault();
      callbacks.updateState(
        addParentReward(callbacks.getState(), titleIn.value, emojiIn.value, Number(costIn.value)),
      );
      callbacks.showToast('🎁 Reward added!');
      render();
    });

    const bonusRow = document.createElement('div');
    bonusRow.style.cssText = 'display:flex;align-items:center;gap:8px;margin-top:14px;flex-wrap:wrap;';
    bonusRow.innerHTML = '<span style="font-size:13px;font-weight:800;color:#5d528f">Give bonus stars for good effort:</span>';
    [2, 5, 10].forEach((amt) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'secondary-btn';
      b.textContent = `+${amt} ⭐`;
      b.addEventListener('click', () => {
        callbacks.updateState(grantBonusStars(callbacks.getState(), amt));
        callbacks.showToast(`⭐ Added ${amt} bonus stars!`);
        render();
      });
      bonusRow.appendChild(b);
    });

    rewardsSec.append(list, addForm, bonusRow);

    // 4. Progress breakdown
    const statsSec = document.createElement('div');
    statsSec.className = 'parent-section';
    statsSec.innerHTML = '<h3>📊 Skill Progress</h3>';
    const table = document.createElement('table');
    table.className = 'skill-table';
    table.innerHTML = `
      <thead><tr><th>Game</th><th>Played</th><th>Correct</th><th>Accuracy</th></tr></thead>
      <tbody>
        ${GAMES.map((g) => {
          const s = state.perGame[g.id];
          const played = s?.played ?? 0;
          const correct = s?.correct ?? 0;
          const acc = played > 0 ? `${Math.round((correct / played) * 100)}%` : '—';
          return `<tr><td>${g.icon} ${g.title}</td><td>${played}</td><td>${correct}</td><td>${acc}</td></tr>`;
        }).join('')}
      </tbody>
    `;
    statsSec.appendChild(table);

    // 5. Backup & reset
    const dataSec = document.createElement('div');
    dataSec.className = 'parent-section';
    dataSec.innerHTML = '<h3>💾 Backup & Device Transfer</h3>';
    const btnRow = document.createElement('div');
    btnRow.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;';

    const exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.className = 'secondary-btn';
    exportBtn.textContent = '⬇️ Export Progress (JSON)';
    exportBtn.addEventListener('click', () => {
      const blob = new Blob([exportStateJson(callbacks.getState())], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'little-learner-backup.json';
      a.click();
      URL.revokeObjectURL(url);
      callbacks.showToast('📥 Backup downloaded!');
    });

    const importLabel = document.createElement('label');
    importLabel.className = 'secondary-btn';
    importLabel.style.cursor = 'pointer';
    importLabel.textContent = '⬆️ Import Backup';
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'application/json';
    fileInput.style.display = 'none';
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const imported = importStateJson(text);
        callbacks.updateState(imported);
        callbacks.showToast('✅ Progress restored!');
        render();
      } catch {
        callbacks.showToast('⚠️ Could not read backup file.');
      }
    });
    importLabel.appendChild(fileInput);

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'danger-btn';
    let confirmStep = false;
    resetBtn.textContent = 'Reset All Data';
    resetBtn.addEventListener('click', () => {
      if (!confirmStep) {
        confirmStep = true;
        resetBtn.textContent = 'Tap again to confirm reset';
        return;
      }
      callbacks.updateState(createDefaultState());
      callbacks.showToast('Progress reset.');
      render();
    });

    btnRow.append(exportBtn, importLabel, resetBtn);
    dataSec.appendChild(btnRow);

    panel.append(settingsSec, claimsSec, rewardsSec, statsSec, dataSec);
  }

  render();
}

function createField(
  label: string,
  type: string,
  value: string,
): { wrap: HTMLLabelElement; input: HTMLInputElement } {
  const input = document.createElement('input');
  input.type = type;
  input.value = value;
  return { wrap: wrapField(label, input), input };
}

function wrapField(label: string, control: HTMLElement): HTMLLabelElement {
  const wrap = document.createElement('label');
  wrap.className = 'field';
  wrap.append(document.createTextNode(label), control);
  return wrap;
}
