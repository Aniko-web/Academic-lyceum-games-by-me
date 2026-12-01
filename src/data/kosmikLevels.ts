import { CollisionSoundType } from '../utils/kosmikAudio';

export interface KosmikGiven {
  label: string;
  value: string;
}

export interface KosmikInputConfig {
  id: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  hasSlider: boolean;
  hint: string;
}

export type KosmikObjectKind =
  | 'ship'
  | 'capsule'
  | 'pod'
  | 'drone'
  | 'asteroid'
  | 'probe'
  | 'satellite'
  | 'booster'
  | 'capsuleMain';

export interface KosmikSimObject {
  kind: KosmikObjectKind;
  label: string;
  mass: number;
  x: number;
  v: number;
  color: string;
}

export interface KosmikGhostObject {
  kind: KosmikObjectKind;
  label: string;
  x: number;
  v: number;
}

export interface KosmikTargetZone {
  min: number;
  max: number;
  label: string;
}

export interface KosmikSimState {
  worldMin: number;
  worldMax: number;
  timeScale: number;
  simTime: number;
  postEventTime?: number;
  phase: string;
  eventTriggered: boolean;
  stationX: number | null;
  separationX?: number;
  targetZone: KosmikTargetZone | null;
  ghostObj: KosmikGhostObject | null;
  obj1: KosmikSimObject;
  obj2: KosmikSimObject;
  pInitial: number;
  pFinal: number;
  params?: Record<string, number>;
}

export interface KosmikStepHooks {
  onEvent: (type: CollisionSoundType, worldX: number) => void;
  emitExhaust: (worldX: number, worldY: number, dir: number) => void;
}

export interface KosmikAnalysisStep {
  title: string;
  text: string;
  math?: string;
}

export interface KosmikEvaluation {
  success: boolean;
  error: number;
  verdict: string;
  canvasCallout: string;
  focusX: number;
  steps: KosmikAnalysisStep[];
}

export interface KosmikLevel {
  id: number;
  shortName: string;
  title: string;
  scenario: string;
  formulaHtml: string;
  formulaNote: string;
  givens: KosmikGiven[];
  inputs: KosmikInputConfig[];
  createInitialState: () => KosmikSimState;
  prepareRun: (state: KosmikSimState, params: Record<string, number>) => void;
  step: (state: KosmikSimState, dt: number, hooks: KosmikStepHooks) => { done: boolean };
  evaluate: (state: KosmikSimState, params: Record<string, number>) => KosmikEvaluation;
}

const WORLD_MIN_X = 0;
const WORLD_MAX_X = 60;

function roundTo(val: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round(val * f) / f;
}

export const KOSMIK_LEVELS: KosmikLevel[] = [
  {
    id: 1,
    shortName: '1. Reaktiv',
    title: 'Reaktiv Harakat (Tinch holatdan start)',
    scenario:
      'Vaznsizlikdagi tinch turgan kosmik kema (M = 1000 kg) stansiyaga v_nishon = 4 m/s tezlik bilan tutashishi kerak. Orqaga otiladigan yonilg‘i kapsulasi massasi (m) va chiqish tezligini (u) shunday tanlangki, kema kerakli tezlikka erishsin.',
    formulaHtml: 'M · v<sub>nishon</sub> = m · u',
    formulaNote:
      'Boshlang‘ich impuls P_bosh = 0. Kapsula chapga (−u) otilganda, kema o‘ngga (+v) harakatlanadi: P_yak = M·v − m·u = 0.',
    givens: [
      { label: 'Kema massasi (M)', value: '1000 kg' },
      { label: 'Boshlang‘ich tezlik', value: '0 m/s' },
      { label: 'Nishon tezlik (v_nishon)', value: '4.0 m/s' },
      { label: 'Ruxsat etilgan og‘ish', value: '±0.15 m/s' },
    ],
    inputs: [
      {
        id: 'fuelMass',
        label: 'Yonilg‘i kapsulasi massasi (m)',
        unit: 'kg',
        min: 50,
        max: 500,
        step: 10,
        defaultValue: 100,
        hasSlider: true,
        hint: '50 – 500 kg',
      },
      {
        id: 'ejectSpeed',
        label: 'Kapsula chiqish tezligi (u)',
        unit: 'm/s',
        min: 5,
        max: 80,
        step: 0.5,
        defaultValue: 20,
        hasSlider: true,
        hint: '5 – 80 m/s',
      },
    ],
    createInitialState() {
      return {
        worldMin: WORLD_MIN_X,
        worldMax: WORLD_MAX_X,
        timeScale: 1.85,
        simTime: 0,
        phase: 'ready',
        eventTriggered: false,
        stationX: 50,
        targetZone: null,
        ghostObj: null,
        obj1: {
          kind: 'ship',
          label: 'Kema',
          mass: 1000,
          x: 20,
          v: 0,
          color: '#F59E0B',
        },
        obj2: {
          kind: 'capsule',
          label: 'Kapsula',
          mass: 100,
          x: 17.5,
          v: 0,
          color: '#38BDF8',
        },
        pInitial: 0,
        pFinal: 0,
      };
    },
    prepareRun(state, params) {
      const m = params.fuelMass;
      const u = params.ejectSpeed;
      state.obj2.mass = m;
      state.pInitial = 0;
      state.pFinal = 0;
      state.params = { m, u };
    },
    step(state, dt, hooks) {
      state.simTime += dt;
      const M = state.obj1.mass;
      const { m, u } = state.params || { m: 100, u: 20 };

      if (!state.eventTriggered && state.simTime >= 0.35) {
        state.eventTriggered = true;
        state.phase = 'ejected';
        state.obj1.v = (m * u) / M;
        state.obj2.v = -u;
        state.pFinal = M * state.obj1.v + m * state.obj2.v;
        hooks.onEvent('separation', state.obj1.x - 1.5);
      }

      state.obj1.x += state.obj1.v * dt;
      state.obj2.x += state.obj2.v * dt;

      if (state.eventTriggered) {
        hooks.emitExhaust(state.obj1.x - 2.1, 0, -1);
      }

      const targetV = 4.0;
      const isAccurate = Math.abs(state.obj1.v - targetV) <= 0.15;
      const stationX = state.stationX ?? 50;

      if (isAccurate && state.obj1.x >= stationX) {
        state.obj1.x = stationX;
        return { done: true };
      }
      if (!isAccurate && state.obj1.v > targetV + 0.15 && state.obj1.x >= stationX + 7.5) {
        state.obj1.x = stationX + 7.5;
        return { done: true };
      }
      if (state.simTime >= 9.0) {
        return { done: true };
      }
      return { done: false };
    },
    evaluate(state, params) {
      const M = 1000;
      const targetV = 4.0;
      const m = params.fuelMass;
      const u = params.ejectSpeed;
      const actualV = (m * u) / M;
      const error = Math.abs(actualV - targetV);
      const success = error <= 0.15;
      const requiredImpulse = M * targetV;
      const studentImpulse = m * u;

      let verdict = 'Tutashuv muvaffaqiyatli amalga oshdi!';
      let canvasCallout = 'MUVAFFAQIYAT ✓';
      let reasonText = `Reaktiv impuls ${studentImpulse} kg·m/s bo‘lib, kerakli ${requiredImpulse} kg·m/s qiymatga mos tushdi.`;

      if (!success) {
        if (actualV > targetV + 0.15) {
          verdict = `Kema juda tez uchdi (${roundTo(actualV, 2)} m/s) va stansiyadan o‘tib ketdi!`;
          canvasCallout = 'O‘TIB KETDI! (JUDA TEZ)';
          reasonText = `Siz tanlagan parametrlar (${m} kg · ${u} m/s = ${studentImpulse} kg·m/s) keragidan ortiq reaktiv impuls berdi. Natijada kema 4.0 m/s o‘rniga ${roundTo(actualV, 2)} m/s tezlik olib, stansiyada to‘xtay olmadi va o‘tib ketdi.`;
        } else {
          verdict = `Kema tezligi juda past (${roundTo(actualV, 2)} m/s) — stansiyaga yetib bormadi!`;
          canvasCallout = 'YETIB BORMADI! (SEKIN)';
          reasonText = `Reaktiv impuls atigi ${studentImpulse} kg·m/s bo‘ldi (talab: ${requiredImpulse} kg·m/s). Kema ${roundTo(actualV, 2)} m/s bilan juda sekin harakatlangani uchun belgilangan vaqtda stansiyaga yetib bora olmadi.`;
        }
      }

      return {
        success,
        error,
        verdict,
        canvasCallout,
        focusX: state.obj1.x,
        steps: [
          {
            title: '1. Nima sodir bo‘ldi?',
            text: reasonText,
          },
          {
            title: '2. Impulsning saqlanish qonuni',
            text: 'Boshlang‘ich holatda kema ham, yonilg‘i kapsulasi ham tinch turgan edi, demak umumiy impuls nolga teng.',
            math: 'P_bosh = 0  ⇒  M · v_kema − m · u = 0',
          },
          {
            title: '3. Hisob-kitob taqqoslovi',
            text: `Siz m = ${m} kg kapsulani u = ${u} m/s tezlik bilan otib yubordingiz.`,
            math: `v_kema = (${m} · ${u}) / ${M} = ${roundTo(actualV, 2)} m/s (Kerakli: ${targetV} m/s)`,
          },
        ],
      };
    },
  },

  {
    id: 2,
    shortName: '2. Tutib olish',
    title: 'Mutlaq Noelastik To‘qnashuv (Yukni tutib olish)',
    scenario:
      'Kema (m₁ = 800 kg, v₁ = 6 m/s) bo‘shliqda tinch turgan ta’minot moduli (m₂ = 400 kg, v₂ = 0 m/s) bilan to‘qnashib, birgalikda harakatlanadi. Tutib olish qisqichlarini ochish uchun umumiy yakuniy tezlikni (v′) oldindan hisoblang.',
    formulaHtml: 'v′ = (m₁·v₁ + m₂·v₂) / (m₁ + m₂)',
    formulaNote:
      'Mutlaq noelastik to‘qnashuvda jismlar birlashib, (m₁ + m₂) massali yagona sistema sifatida bir xil v′ tezlikda harakatlanadi.',
    givens: [
      { label: 'Kema (m₁)', value: '800 kg' },
      { label: 'Kema tezligi (v₁)', value: '6.0 m/s' },
      { label: 'Yuk moduli (m₂)', value: '400 kg' },
      { label: 'Yuk tezligi (v₂)', value: '0 m/s' },
    ],
    inputs: [
      {
        id: 'predictedV',
        label: 'Kutilayotgan umumiy tezlik (v′)',
        unit: 'm/s',
        min: 0,
        max: 10,
        step: 0.1,
        defaultValue: 3.0,
        hasSlider: true,
        hint: '0.1 m/s aniqlikda',
      },
    ],
    createInitialState() {
      return {
        worldMin: WORLD_MIN_X,
        worldMax: WORLD_MAX_X,
        timeScale: 1.85,
        simTime: 0,
        postEventTime: 0,
        phase: 'approach',
        eventTriggered: false,
        stationX: 51,
        targetZone: null,
        ghostObj: null,
        obj1: {
          kind: 'ship',
          label: 'Kema',
          mass: 800,
          x: 10,
          v: 6,
          color: '#F59E0B',
        },
        obj2: {
          kind: 'pod',
          label: 'Yuk moduli',
          mass: 400,
          x: 28,
          v: 0,
          color: '#38BDF8',
        },
        pInitial: 4800,
        pFinal: 4800,
      };
    },
    prepareRun(state, params) {
      state.params = { predictedV: params.predictedV };
      state.pInitial = 800 * 6 + 400 * 0;
      state.pFinal = state.pInitial;
    },
    step(state, dt, hooks) {
      state.simTime += dt;
      const exactV = 4.0;
      const pred = state.params?.predictedV ?? 3.0;
      const isMatch = Math.abs(pred - exactV) <= 0.1;

      if (!state.eventTriggered) {
        state.obj1.x += state.obj1.v * dt;
        if (state.obj1.x + 2.4 >= state.obj2.x) {
          state.eventTriggered = true;
          state.phase = 'docked';
          state.obj1.x = state.obj2.x - 2.4;
          state.obj1.v = exactV;
          state.obj2.v = exactV;
          state.pFinal = (800 + 400) * exactV;
          state.ghostObj = {
            kind: 'pod',
            label: `Taxmin (${pred.toFixed(1)} m/s)`,
            x: state.obj2.x,
            v: pred,
          };
          hooks.onEvent('inelastic', state.obj2.x - 1.2);
        }
      } else {
        state.postEventTime = (state.postEventTime ?? 0) + dt;
        state.obj1.x += state.obj1.v * dt;
        state.obj2.x += state.obj2.v * dt;
        if (state.ghostObj) {
          state.ghostObj.x += state.ghostObj.v * dt;
        }

        if (!isMatch && state.postEventTime >= 2.2) {
          return { done: true };
        }
        const stationX = state.stationX ?? 51;
        if (state.obj2.x >= stationX) {
          state.obj2.x = stationX;
          state.obj1.x = stationX - 2.4;
          return { done: true };
        }
      }
      return { done: false };
    },
    evaluate(state, params) {
      const exactV = 4.0;
      const pred = params.predictedV;
      const error = Math.abs(pred - exactV);
      const success = error <= 0.1;

      let verdict = 'Qisqichlar sinxron ochildi — yuk muvaffaqiyatli tutib olindi!';
      let canvasCallout = 'TUTASHDI ✓';
      let reasonText =
        'Qisqichlar tezligi haqiqiy umumiy tezlik (4.0 m/s) bilan aniq mos keldi va yuk stansiyaga xavfsiz yetkazildi.';

      if (!success) {
        if (pred > exactV) {
          verdict = `Qisqichlar juda tez ishladi (${roundTo(pred, 2)} m/s) — yukdan o‘tib ketdi!`;
          canvasCallout = 'O‘TIB KETDI! (QISQICH TEZ)';
          reasonText = `Siz kiritgan tezlik (${roundTo(pred, 2)} m/s) haqiqiy birlashgan tezlikdan (4.0 m/s) katta. To‘qnashuvda massa 800 dan 1200 kg ga ortgani uchun kema sekinlashdi, qisqichlar esa oldinga o‘tib ketib yukni tutolmadi.`;
        } else {
          verdict = `Qisqichlar juda sekin sozlandi (${roundTo(pred, 2)} m/s) — yuk ortda qoldi!`;
          canvasCallout = 'KECHIKDI! (QISQICH SEKIN)';
          reasonText = `Siz kiritgan tezlik (${roundTo(pred, 2)} m/s) haqiqiy tezlikdan (4.0 m/s) kichik. Qisqichlar sekin yopilgani sababli yuk moduli tutashuv nuqtasidan sirg‘alib ketdi.`;
        }
      }

      return {
        success,
        error,
        verdict,
        canvasCallout,
        focusX: state.obj2.x,
        steps: [
          {
            title: '1. Nima sodir bo‘ldi?',
            text: reasonText,
          },
          {
            title: '2. Boshlang‘ich impulsni hisoblash',
            text: 'To‘qnashuvdan oldin faqat kema harakatlanayotgan edi.',
            math: 'P_bosh = m₁·v₁ + m₂·v₂ = 800 · 6 + 400 · 0 = 4800 kg·m/s',
          },
          {
            title: '3. Birlashgandan keyingi umumiy tezlik',
            text: 'Jismlar birlashganda umumiy massa M = m₁ + m₂ = 1200 kg ga teng bo‘ladi.',
            math: `v′ = 4800 / (800 + 400) = 4.0 m/s (Sizning taxminingiz: ${roundTo(pred, 2)} m/s)`,
          },
        ],
      };
    },
  },

  {
    id: 3,
    shortName: '3. Asteroid',
    title: 'Qarama-qarshi Noelastik To‘qnashuv (Asteroidni to‘xtatish)',
    scenario:
      'Xavfli asteroid (m₂ = 500 kg) stansiyaga qarab v₂ = −8 m/s tezlikda yaqinlashmoqda. Tutib oluvchi dronni (m₁ = 250 kg) shunday v₁ tezlik bilan uchiringki, to‘qnashuvdan keyin birlashgan sistema butunlay to‘xtasin (v′ = 0).',
    formulaHtml: 'm₁·v₁ + m₂·v₂ = (m₁ + m₂)·v′ = 0',
    formulaNote:
      'Qarama-qarshi yo‘nalgan impulslar teng va teskari ishorali bo‘lsa (p₁ + p₂ = 0), sistema to‘qnashuvdan so‘ng to‘xtaydi.',
    givens: [
      { label: 'Dron massasi (m₁)', value: '250 kg' },
      { label: 'Asteroid (m₂)', value: '500 kg' },
      { label: 'Asteroid tezligi (v₂)', value: '−8.0 m/s' },
      { label: 'Maqsad tezlik (v′)', value: '0 m/s' },
    ],
    inputs: [
      {
        id: 'droneSpeed',
        label: 'Dron uchish tezligi (v₁)',
        unit: 'm/s',
        min: 2,
        max: 30,
        step: 0.5,
        defaultValue: 10,
        hasSlider: true,
        hint: 'O‘ngga (+) yo‘nalishda',
      },
    ],
    createInitialState() {
      return {
        worldMin: WORLD_MIN_X,
        worldMax: WORLD_MAX_X,
        timeScale: 1.55,
        simTime: 0,
        postEventTime: 0,
        phase: 'intercept',
        eventTriggered: false,
        stationX: 7,
        targetZone: null,
        ghostObj: null,
        obj1: {
          kind: 'drone',
          label: 'Dron',
          mass: 250,
          x: 13,
          v: 10,
          color: '#F59E0B',
        },
        obj2: {
          kind: 'asteroid',
          label: 'Asteroid',
          mass: 500,
          x: 52,
          v: -8,
          color: '#38BDF8',
        },
        pInitial: 0,
        pFinal: 0,
      };
    },
    prepareRun(state, params) {
      const v1 = params.droneSpeed;
      state.obj1.v = v1;
      state.params = { v1 };
      state.pInitial = 250 * v1 + 500 * -8;
      state.pFinal = state.pInitial;
    },
    step(state, dt, hooks) {
      state.simTime += dt;
      const v1 = state.params?.v1 ?? 10;

      if (!state.eventTriggered) {
        state.obj1.x += state.obj1.v * dt;
        state.obj2.x += state.obj2.v * dt;
        hooks.emitExhaust(state.obj1.x - 1.5, 0, -1);

        if (state.obj1.x + 2.1 >= state.obj2.x) {
          state.eventTriggered = true;
          state.phase = 'impacted';
          const vPrime = (250 * v1 + 500 * -8) / 750;
          const mid = (state.obj1.x + state.obj2.x) / 2;
          state.obj1.x = mid - 1.05;
          state.obj2.x = mid + 1.05;
          state.obj1.v = vPrime;
          state.obj2.v = vPrime;
          state.pFinal = 750 * vPrime;
          hooks.onEvent('inelastic', mid);
        }
      } else {
        state.postEventTime = (state.postEventTime ?? 0) + dt;
        state.obj1.x += state.obj1.v * dt;
        state.obj2.x += state.obj2.v * dt;

        const stationX = state.stationX ?? 7;
        if (state.obj1.x <= stationX + 1.6) {
          state.obj1.x = stationX + 1.6;
          state.obj2.x = stationX + 3.7;
          return { done: true };
        }
        if (state.obj2.x >= 55 || state.postEventTime >= 2.4) {
          return { done: true };
        }
      }
      return { done: false };
    },
    evaluate(state, params) {
      const exactV1 = 16.0;
      const v1 = params.droneSpeed;
      const vPrime = (250 * v1 + 500 * -8) / 750;
      const error = Math.abs(v1 - exactV1);
      const success = Math.abs(vPrime) <= 0.15;

      let verdict = 'Asteroid to‘liq to‘xtatildi — stansiya xavfsiz!';
      let canvasCallout = 'TO‘XTATILDI ✓';
      let reasonText =
        'Dronning o‘ngga yo‘nalgan impulsi (+4000 kg·m/s) asteroid impulsini (−4000 kg·m/s) to‘liq qopladi va sistema tinch holatga keldi.';

      if (!success) {
        if (vPrime < 0) {
          verdict = `Dron impulsi kamlik qildi — asteroid stansiya tomon uchib ketdi! (v′ = ${roundTo(vPrime, 2)} m/s)`;
          canvasCallout = 'STANSIYAGA URILDI!';
          reasonText = `Siz tanlagan v₁ = ${v1} m/s tezlikda dron impulsi (${250 * v1} kg·m/s) asteroid impulsidan (−4000 kg·m/s) kichik bo‘ldi. Natijada asteroid to‘xtamasdan ${roundTo(vPrime, 2)} m/s tezlik bilan stansiyaga qarab harakatda davom etdi.`;
        } else {
          verdict = `Dron juda tez uchdi — asteroidni orqaga surib yubordi! (v′ = +${roundTo(vPrime, 2)} m/s)`;
          canvasCallout = 'ORQAGA SURILDI! (JUDA TEZ)';
          reasonText = `Siz tanlagan v₁ = ${v1} m/s tezlik keragidan ortiq (${250 * v1} kg·m/s > 4000 kg·m/s). Ortiqcha impuls tufayli sistema to‘xtash o‘rniga +${roundTo(vPrime, 2)} m/s tezlik bilan o‘ngga surilib ketdi.`;
        }
      }

      return {
        success,
        error,
        verdict,
        canvasCallout,
        focusX: (state.obj1.x + state.obj2.x) / 2,
        steps: [
          {
            title: '1. Nima sodir bo‘ldi?',
            text: reasonText,
          },
          {
            title: '2. Asteroid impulsi',
            text: 'Asteroid chapga (−x yo‘nalishda) harakatlanayotgani uchun uning impulsi manfiy.',
            math: 'p₂ = m₂ · v₂ = 500 · (−8) = −4000 kg·m/s',
          },
          {
            title: '3. To‘xtatish sharti (v′ = 0)',
            text: 'Umumiy impuls nol bo‘lishi uchun dron impulsi +4000 kg·m/s bo‘lishi kerak.',
            math: `250 · v₁ − 4000 = 0  ⇒  v₁ = 16.0 m/s (Siz: ${roundTo(v1, 2)} m/s)`,
          },
        ],
      };
    },
  },

  {
    id: 4,
    shortName: '4. Elastik',
    title: 'Mutlaq Elastik To‘qnashuv (Bilyard effekti)',
    scenario:
      'Harakatlanayotgan zond (m₁ = 200 kg, v₁ = 10 m/s) tinch turgan sun’iy yo‘ldosh (m₂ = 600 kg, v₂ = 0 m/s) bilan mutlaq elastik to‘qnashadi. Impuls va kinetik energiyaning saqlanishidan foydalanib, to‘qnashuvdan keyingi v₁′ va v₂′ tezliklarni toping.',
    formulaHtml: 'v₁′ = [(m₁−m₂)/(m₁+m₂)]·v₁  |  v₂′ = [2m₁/(m₁+m₂)]·v₁',
    formulaNote:
      'Ishora qoidasi: o‘ngga harakat musbat (+), chapga qaytish manfiy (−) bilan belgilanadi.',
    givens: [
      { label: 'Zond (m₁)', value: '200 kg' },
      { label: 'Zond tezligi (v₁)', value: '10.0 m/s' },
      { label: 'Yo‘ldosh (m₂)', value: '600 kg' },
      { label: 'Yo‘ldosh tezligi (v₂)', value: '0 m/s' },
    ],
    inputs: [
      {
        id: 'predV1',
        label: 'Zondning keyingi tezligi (v₁′)',
        unit: 'm/s',
        min: -15,
        max: 15,
        step: 0.5,
        defaultValue: -2,
        hasSlider: true,
        hint: 'Chapga qaytsa manfiy (−) kiriting',
      },
      {
        id: 'predV2',
        label: 'Yo‘ldoshning keyingi tezligi (v₂′)',
        unit: 'm/s',
        min: -10,
        max: 15,
        step: 0.5,
        defaultValue: 4,
        hasSlider: true,
        hint: 'O‘ngga (+) yo‘nalish',
      },
    ],
    createInitialState() {
      return {
        worldMin: WORLD_MIN_X,
        worldMax: WORLD_MAX_X,
        timeScale: 1.65,
        simTime: 0,
        postEventTime: 0,
        phase: 'approach',
        eventTriggered: false,
        stationX: null,
        targetZone: { min: 45, max: 53, label: 'Nishon orbita' },
        ghostObj: null,
        obj1: {
          kind: 'probe',
          label: 'Zond',
          mass: 200,
          x: 11,
          v: 10,
          color: '#F59E0B',
        },
        obj2: {
          kind: 'satellite',
          label: 'Yo‘ldosh',
          mass: 600,
          x: 29,
          v: 0,
          color: '#38BDF8',
        },
        pInitial: 2000,
        pFinal: 2000,
      };
    },
    prepareRun(state, params) {
      state.params = { predV1: params.predV1, predV2: params.predV2 };
      state.pInitial = 200 * 10;
      state.pFinal = 2000;
    },
    step(state, dt, hooks) {
      state.simTime += dt;
      const predV2 = state.params?.predV2 ?? 4;

      if (!state.eventTriggered) {
        state.obj1.x += state.obj1.v * dt;
        if (state.obj1.x + 2.2 >= state.obj2.x) {
          state.eventTriggered = true;
          state.phase = 'rebounded';
          const m1 = 200;
          const m2 = 600;
          const v1 = 10;
          const v1Prime = ((m1 - m2) / (m1 + m2)) * v1; // -5.0 m/s
          const v2Prime = ((2 * m1) / (m1 + m2)) * v1; // +5.0 m/s
          state.obj1.x = state.obj2.x - 2.2;
          state.obj1.v = v1Prime;
          state.obj2.v = v2Prime;
          state.pFinal = m1 * v1Prime + m2 * v2Prime;
          state.ghostObj = {
            kind: 'satellite',
            label: `Taxmin (${predV2.toFixed(1)} m/s)`,
            x: state.obj2.x,
            v: predV2,
          };
          hooks.onEvent('elastic', state.obj2.x - 1.1);
        }
      } else {
        state.postEventTime = (state.postEventTime ?? 0) + dt;
        state.obj1.x += state.obj1.v * dt;
        state.obj2.x += state.obj2.v * dt;
        if (state.ghostObj) {
          state.ghostObj.x += state.ghostObj.v * dt;
        }
        if (state.obj2.x >= 49 || state.postEventTime >= 4.0) {
          return { done: true };
        }
      }
      return { done: false };
    },
    evaluate(state, params) {
      const exactV1 = -5.0;
      const exactV2 = 5.0;
      const err1 = Math.abs(params.predV1 - exactV1);
      const err2 = Math.abs(params.predV2 - exactV2);
      const error = (err1 + err2) / 2;
      const success = err1 <= 0.15 && err2 <= 0.15;

      let verdict = 'Yo‘naltiruvchi tizim aniq sozlandi — yo‘ldosh orbitaga joylashdi!';
      let canvasCallout = 'ORBITAGA TUSHDI ✓';
      let reasonText =
        'Zond −5.0 m/s bilan orqaga qaytdi, yo‘ldosh esa +5.0 m/s bilan nishon orbitaga aniq kirdi.';

      if (!success) {
        const issues: string[] = [];
        if (err1 > 0.15) {
          if (params.predV1 >= 0) {
            issues.push(
              `Siz zondni oldinga (+${params.predV1} m/s) ketadi deb o‘yladingiz, lekin yengil zond og‘ir yo‘ldoshga urilib orqaga (−5.0 m/s) qaytadi`
            );
          } else {
            issues.push(
              `Zond qaytish tezligi v₁′ = −5.0 m/s bo‘lishi kerak edi (siz ${params.predV1} m/s kiritdingiz)`
            );
          }
        }
        if (err2 > 0.15) {
          if (params.predV2 > exactV2) {
            issues.push(
              `Yo‘ldosh tezligini juda katta (${params.predV2} m/s) kiritdingiz — u nishon orbitadan o‘tib ketardi`
            );
          } else {
            issues.push(
              `Yo‘ldosh tezligini juda past (${params.predV2} m/s) kiritdingiz — u nishon orbitaga yetmasdan ortda qolardi`
            );
          }
        }
        verdict = 'Elastik to‘qnashuv tezliklari noto‘g‘ri hisoblandi!';
        canvasCallout = params.predV2 > exactV2 ? 'TAXMIN O‘TIB KETDI ✕' : 'HISOBDA XATOLIK ✕';
        reasonText = `${issues.join('. ')}.`;
      }

      return {
        success,
        error,
        verdict,
        canvasCallout,
        focusX: state.obj2.x,
        steps: [
          {
            title: '1. Nima sodir bo‘ldi?',
            text: reasonText,
          },
          {
            title: '2. Zondning qaytish tezligi (v₁′)',
            text: 'Yengil zond (200 kg) og‘ir yo‘ldoshga (600 kg) urilib, orqaga qaytadi.',
            math: `v₁′ = ((200 − 600) / (200 + 600)) · 10 = −5.0 m/s (Siz: ${roundTo(params.predV1, 2)} m/s)`,
          },
          {
            title: '3. Yo‘ldoshning olgan tezligi (v₂′)',
            text: 'Impuls va kinetik energiya saqlanishidan yo‘ldosh +5.0 m/s tezlik oladi.',
            math: `v₂′ = (2 · 200 / 800) · 10 = 5.0 m/s (Siz: ${roundTo(params.predV2, 2)} m/s)`,
          },
        ],
      };
    },
  },

  {
    id: 5,
    shortName: '5. Bo‘linish',
    title: 'Kema Bo‘linishi (Portlash / Ajralish)',
    scenario:
      'Harakatlanayotgan ikki bosqichli raketa (M_umumiy = 1200 kg, v₀ = 5 m/s) fazoda ajraladi. Orqa tezlatkich (m₁ = 400 kg) v₁′ = −1 m/s tezlik bilan orqaga ketadi. Asosiy kapsula (m₂ = 800 kg) nishon darvozasiga kirishi uchun uning v₂′ tezligini hisoblang.',
    formulaHtml: '(m₁ + m₂)·v₀ = m₁·v₁′ + m₂·v₂′',
    formulaNote:
      'Ichki portlash/ajralish kuchlari tizimning umumiy impulsini o‘zgartirmaydi: P_bosh = P_yak.',
    givens: [
      { label: 'Umumiy massa (M)', value: '1200 kg' },
      { label: 'Boshlang‘ich tezlik (v₀)', value: '5.0 m/s' },
      { label: 'Tezlatkich (m₁, v₁′)', value: '400 kg, −1 m/s' },
      { label: 'Asosiy kapsula (m₂)', value: '800 kg' },
    ],
    inputs: [
      {
        id: 'predV2',
        label: 'Asosiy kapsula tezligi (v₂′)',
        unit: 'm/s',
        min: 0,
        max: 16,
        step: 0.1,
        defaultValue: 6.0,
        hasSlider: true,
        hint: '0.1 m/s aniqlikda',
      },
    ],
    createInitialState() {
      return {
        worldMin: WORLD_MIN_X,
        worldMax: WORLD_MAX_X,
        timeScale: 1.7,
        simTime: 0,
        phase: 'joined',
        eventTriggered: false,
        stationX: 50,
        targetZone: null,
        ghostObj: null,
        obj1: {
          kind: 'booster',
          label: 'Tezlatkich',
          mass: 400,
          x: 10,
          v: 5,
          color: '#F59E0B',
        },
        obj2: {
          kind: 'capsuleMain',
          label: 'Asosiy kapsula',
          mass: 800,
          x: 13.1,
          v: 5,
          color: '#38BDF8',
        },
        separationX: 25,
        pInitial: 6000,
        pFinal: 6000,
      };
    },
    prepareRun(state, params) {
      state.params = { predV2: params.predV2 };
      state.pInitial = 1200 * 5;
      state.pFinal = 6000;
    },
    step(state, dt, hooks) {
      state.simTime += dt;
      const pred = state.params?.predV2 ?? 6.0;

      if (!state.eventTriggered) {
        state.obj1.x += state.obj1.v * dt;
        state.obj2.x += state.obj2.v * dt;

        if (state.obj2.x >= (state.separationX ?? 25)) {
          state.eventTriggered = true;
          state.phase = 'separated';
          state.obj1.v = -1.0;
          state.obj2.v = 8.0;
          state.pFinal = 400 * -1.0 + 800 * 8.0; // 6000
          state.ghostObj = {
            kind: 'capsuleMain',
            label: `Taxmin (${pred.toFixed(1)} m/s)`,
            x: state.obj2.x,
            v: pred,
          };
          hooks.onEvent('separation', (state.obj1.x + state.obj2.x) / 2);
        }
      } else {
        state.obj1.x += state.obj1.v * dt;
        state.obj2.x += state.obj2.v * dt;
        if (state.ghostObj) {
          state.ghostObj.x += state.ghostObj.v * dt;
        }
        hooks.emitExhaust(state.obj2.x - 1.8, 0, -1);

        const stationX = state.stationX ?? 50;
        if (state.obj2.x >= stationX) {
          state.obj2.x = stationX;
          return { done: true };
        }
      }
      return { done: false };
    },
    evaluate(state, params) {
      const exactV2 = 8.0;
      const pred = params.predV2;
      const error = Math.abs(pred - exactV2);
      const success = error <= 0.15;

      let verdict = 'Darvoza sinxronlandi — asosiy kapsula muvaffaqiyatli o‘tdi!';
      let canvasCallout = 'DARVOZADAN O‘TDI ✓';
      let reasonText =
        'Asosiy kapsula haqiqiy 8.0 m/s tezlikda uchdi va darvoza aynan shu tezlikka ochilgani uchun muammosiz qabul qilindi.';

      if (!success) {
        if (pred > exactV2) {
          verdict = `Siz kiritgan tezlik (${roundTo(pred, 2)} m/s) juda katta — darvoza ertaroq yopildi!`;
          canvasCallout = 'O‘TIB KETDI! (DARVOZA TEZ)';
          reasonText = `Kapsulaning haqiqiy tezligi 8.0 m/s edi, siz esa ${roundTo(pred, 2)} m/s kiritdingiz. Darvoza tezroq vaqtga sozlangani uchun kapsula yetib kelmasidan yopilib qoldi.`;
        } else {
          verdict = `Siz kiritgan tezlik (${roundTo(pred, 2)} m/s) juda kichik — kapsula darvozaga urildi!`;
          canvasCallout = 'DARVOZA BLOKLANDI!';
          reasonText = `Tezlatkich orqaga (−1 m/s) ketganda kapsula tezlashib 8.0 m/s ga chiqdi. Siz ${roundTo(pred, 2)} m/s deb hisoblaganingiz uchun darvoza hali ochilmasidan kapsula yetib kelib urildi.`;
        }
      }

      return {
        success,
        error,
        verdict,
        canvasCallout,
        focusX: state.stationX ?? 50,
        steps: [
          {
            title: '1. Nima sodir bo‘ldi?',
            text: reasonText,
          },
          {
            title: '2. Ajralishdan oldingi umumiy impuls',
            text: 'Ikkala bosqich birgalikda v₀ = 5 m/s tezlik bilan harakatlanmoqda.',
            math: 'P_bosh = (400 + 800) · 5 = 6000 kg·m/s',
          },
          {
            title: '3. Ajralishdan keyingi muvozanat',
            text: 'Tezlatkich −400 kg·m/s impuls bilan orqaga ketganda, kapsula qolgan va kompensatsiya impulsini oladi.',
            math: `6000 = 400·(−1) + 800·v₂′  ⇒  v₂′ = 6400 / 800 = 8.0 m/s (Siz: ${roundTo(pred, 2)} m/s)`,
          },
        ],
      };
    },
  },
];
