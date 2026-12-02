import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  GraduationCap,
  HelpCircle,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import { UnoPalette } from '../palettes';
import { ActiveColor, UnoCard } from '../types/uno';
import { UnoCardView } from './UnoCardView';
import { soundFX } from '../utils/sound';

interface LearnUnoViewProps {
  palette: UnoPalette;
  showSymbols: boolean;
  onExit: () => void;
  onStartPracticeBotMatch: () => void;
}

interface LessonConfig {
  id: number;
  title: string;
  goal: string;
  tip: string;
}

const LESSONS: LessonConfig[] = [
  {
    id: 1,
    title: 'Renk veya Sayı Eşleştirme',
    goal: 'Ortadaki açık kartla aynı renkte veya aynı sayıda bir kart oyna.',
    tip: 'Hem rengi hem sayısı farklı olan kartlar oynanamaz.',
  },
  {
    id: 2,
    title: 'Kart Çekme Kuralı',
    goal: 'Oynayacak uygun kartın yoksa soldaki kapalı desteden 1 kart çek.',
    tip: 'Çektiğin kart ortadaki karta uyuyorsa hemen oynayabilirsin!',
  },
  {
    id: 3,
    title: 'Pas ve Yön Değiştir',
    goal: 'Sıradaki rakibi durdurmak için Pas (Ø) veya Yön Değiştir (⇄) kartını oyna.',
    tip: '2 kişilik oyunlarda Yön Değiştir kartı da rakibin sırasını atlar.',
  },
  {
    id: 4,
    title: '+2 Ceza Kartı',
    goal: 'Sıradaki rakibe 2 kart çektirmek ve sırasını atlatmak için +2 oyna.',
    tip: 'Renk veya +2 sembolü uyduğunda +2 kartını atabilirsin.',
  },
  {
    id: 5,
    title: 'Joker: Renk Seç',
    goal: 'Herhangi bir anda Renk Seç kartını oyna ve masanın yeni rengini belirle.',
    tip: 'Elinde en çok hangi renk varsa onu seçmek sana avantaj sağlar.',
  },
  {
    id: 6,
    title: 'UNO! Demeyi Unutma',
    goal: 'Elinde 2 kart varken önce UNO! butonuna bas, ardından uygun kartını oyna.',
    tip: 'UNO demeden 1 karta düşersen rakiplerin seni yakalayıp +2 ceza verebilir.',
  },
];

const COLOR_ORDER: ActiveColor[] = ['red', 'blue', 'green', 'yellow'];

export const LearnUnoView: React.FC<LearnUnoViewProps> = ({
  palette,
  showSymbols,
  onExit,
  onStartPracticeBotMatch,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [stepDone, setStepDone] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isFeedbackPositive, setIsFeedbackPositive] = useState(false);

  // Per-step interactive state
  const [step1Top, setStep1Top] = useState<UnoCard>({ id: 'l1_top', color: 'blue', value: '5' });
  const [step2Drawn, setStep2Drawn] = useState(false);
  const [step2Played, setStep2Played] = useState(false);
  const [step3Direction, setStep3Direction] = useState<1 | -1>(1);
  const [step3Played, setStep3Played] = useState<UnoCard | null>(null);
  const [step4BotCards, setStep4BotCards] = useState(2);
  const [step5PickingColor, setStep5PickingColor] = useState(false);
  const [step5ActiveColor, setStep5ActiveColor] = useState<ActiveColor>('red');
  const [step6SaidUno, setStep6SaidUno] = useState(false);
  const [step6Played, setStep6Played] = useState(false);

  const lesson = LESSONS[stepIndex];

  const resetLessonStates = () => {
    setStepDone(false);
    setFeedback(null);
    setIsFeedbackPositive(false);
    setStep1Top({ id: 'l1_top', color: 'blue', value: '5' });
    setStep2Drawn(false);
    setStep2Played(false);
    setStep3Direction(1);
    setStep3Played(null);
    setStep4BotCards(2);
    setStep5PickingColor(false);
    setStep5ActiveColor('red');
    setStep6SaidUno(false);
    setStep6Played(false);
  };

  const goToStep = (idx: number) => {
    resetLessonStates();
    setStepIndex(idx);
  };

  const handleNext = () => {
    if (stepIndex < LESSONS.length - 1) {
      goToStep(stepIndex + 1);
    }
  };

  /* ---- Step 1 Hand ---- */
  const step1Hand: UnoCard[] = [
    { id: 'l1_1', color: 'red', value: '3' },
    { id: 'l1_2', color: 'blue', value: '8' },
    { id: 'l1_3', color: 'green', value: '5' },
    { id: 'l1_4', color: 'yellow', value: '9' },
  ];

  const handleStep1Card = (card: UnoCard) => {
    if (stepDone) return;
    if (card.color === 'blue' || card.value === '5') {
      soundFX.playCard();
      setStep1Top(card);
      setStepDone(true);
      setIsFeedbackPositive(true);
      setFeedback(
        card.color === 'blue'
          ? 'Harika! Mavi 8 kartının rengi ortadaki Mavi 5 ile aynı olduğu için oynandı.'
          : 'Harika! Yeşil 5 kartının sayısı ortadaki Mavi 5 ile aynı olduğu için oynandı.',
      );
    } else {
      soundFX.drawCard();
      setIsFeedbackPositive(false);
      setFeedback('Bu kart uymuyor. Üzerinde 5 yazan veya Mavi renkli bir kart seç.');
    }
  };

  /* ---- Step 2 Hand ---- */
  const step2BaseHand: UnoCard[] = [
    { id: 'l2_1', color: 'blue', value: '2' },
    { id: 'l2_2', color: 'green', value: '4' },
    { id: 'l2_3', color: 'yellow', value: '9' },
  ];
  const step2DrawnCard: UnoCard = { id: 'l2_drawn', color: 'red', value: '4' };
  const step2Hand = step2Drawn && !step2Played ? [...step2BaseHand, step2DrawnCard] : step2BaseHand;

  const handleStep2Draw = () => {
    if (step2Drawn || stepDone) return;
    soundFX.drawCard();
    setStep2Drawn(true);
    setIsFeedbackPositive(true);
    setFeedback('Kırmızı 4 kartını çektin! Ortada Kırmızı 7 var, yani bu kartı hemen oynayabilirsin.');
  };

  const handleStep2Card = (card: UnoCard) => {
    if (stepDone) return;
    if (!step2Drawn) {
      setIsFeedbackPositive(false);
      setFeedback('Elindeki kartların hiçbiri Kırmızı 7 ile uyuşmuyor. Önce soldaki kapalı desteden kart çek.');
      return;
    }
    if (card.id === step2DrawnCard.id) {
      soundFX.playCard();
      setStep2Played(true);
      setStepDone(true);
      setIsFeedbackPositive(true);
      setFeedback('Çok güzel! Çektiğin uygun kartı bekletmeden oynadın.');
    }
  };

  /* ---- Step 3 Hand ---- */
  const step3Hand: UnoCard[] = [
    { id: 'l3_1', color: 'green', value: 'skip' },
    { id: 'l3_2', color: 'green', value: 'reverse' },
    { id: 'l3_3', color: 'red', value: '1' },
  ];

  const handleStep3Card = (card: UnoCard) => {
    if (stepDone) return;
    if (card.value === 'skip') {
      soundFX.actionCard();
      setStep3Played(card);
      setStepDone(true);
      setIsFeedbackPositive(true);
      setFeedback('Pas (Ø) oynandı! Sıradaki oyuncu Ayşe bir tur bekleyecek, sıra Mehmet’e geçti.');
    } else if (card.value === 'reverse') {
      soundFX.actionCard();
      setStep3Direction(-1);
      setStep3Played(card);
      setStepDone(true);
      setIsFeedbackPositive(true);
      setFeedback('Yön Değiştir (⇄) oynandı! Oyun yönü tersine döndü.');
    } else {
      setIsFeedbackPositive(false);
      setFeedback('Bu adımda Yeşil Pas (Ø) veya Yeşil Yön Değiştir (⇄) kartlarından birini dene.');
    }
  };

  /* ---- Step 4 Hand ---- */
  const step4Hand: UnoCard[] = [
    { id: 'l4_1', color: 'yellow', value: 'draw2' },
    { id: 'l4_2', color: 'blue', value: '6' },
  ];

  const handleStep4Card = (card: UnoCard) => {
    if (stepDone) return;
    if (card.value === 'draw2') {
      soundFX.actionCard();
      setStep4BotCards(4);
      setStepDone(true);
      setIsFeedbackPositive(true);
      setFeedback('Süper! Rakip 2 kart çekti (4 karta çıktı) ve bu tur sırasını kaybetti.');
    } else {
      setIsFeedbackPositive(false);
      setFeedback('Sarı +2 kartını seçerek rakibe 2 kart çektir.');
    }
  };

  /* ---- Step 5 Hand ---- */
  const step5Hand: UnoCard[] = [
    { id: 'l5_1', color: 'wild', value: 'wild' },
    { id: 'l5_2', color: 'green', value: '3' },
    { id: 'l5_3', color: 'green', value: '9' },
  ];

  const handleStep5Card = (card: UnoCard) => {
    if (stepDone) return;
    if (card.color === 'wild') {
      soundFX.actionCard();
      setStep5PickingColor(true);
    } else {
      setIsFeedbackPositive(false);
      setFeedback('Ortada Kırmızı 8 var. Siyah Renk Seç (Joker) kartına dokunarak istediğin rengi seç.');
    }
  };

  const handleStep5PickColor = (color: ActiveColor) => {
    setStep5PickingColor(false);
    setStep5ActiveColor(color);
    setStepDone(true);
    setIsFeedbackPositive(true);
    setFeedback(
      `Harika! Yeni aktif renk ${palette.colors[color].label} oldu. Artık sıradaki oyuncu bu renkten devam etmeli.`,
    );
  };

  /* ---- Step 6 Hand ---- */
  const step6Hand: UnoCard[] = [
    { id: 'l6_1', color: 'blue', value: '3' },
    { id: 'l6_2', color: 'green', value: '7' },
  ];

  const handleStep6Uno = () => {
    if (step6SaidUno || stepDone) return;
    soundFX.unoCall();
    setStep6SaidUno(true);
    setIsFeedbackPositive(true);
    setFeedback('UNO! dedin. Şimdi Mavi 3 kartını oynayarak 1 karta düşebilirsin.');
  };

  const handleStep6Card = (card: UnoCard) => {
    if (stepDone) return;
    if (card.color !== 'blue') {
      setIsFeedbackPositive(false);
      setFeedback('Ortada Mavi 9 var, bu yüzden Mavi 3 kartını oynamalısın.');
      return;
    }
    if (!step6SaidUno) {
      soundFX.penalty();
      setIsFeedbackPositive(false);
      setFeedback('Dikkat! Kartını atmadan önce UNO! butonuna basmalısın.');
      return;
    }
    soundFX.victory();
    setStep6Played(true);
    setStepDone(true);
    setIsFeedbackPositive(true);
    setFeedback('Tebrikler! UNO demeyi unutmadın ve tek kartın kaldı. Artık gerçek maça hazırsın!');
  };

  const allCompleted = stepIndex === LESSONS.length - 1 && stepDone;

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 pb-24 sm:py-10 space-y-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onExit}
          style={{ color: palette.textSecondary }}
          className="inline-flex items-center gap-2 text-sm font-semibold hover:opacity-80 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Ana Sayfaya Dön</span>
        </button>

        <div className="flex items-center gap-2 text-xs font-mono-tabular">
          <GraduationCap style={{ color: palette.iconAccent }} className="w-4 h-4" />
          <span>
            Ders {stepIndex + 1} / {LESSONS.length}
          </span>
        </div>
      </div>

      {/* Step Selector Progress Bar */}
      <div className="grid grid-cols-6 gap-2">
        {LESSONS.map((item, idx) => {
          const isCurrent = idx === stepIndex;
          const isPast = idx < stepIndex;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => goToStep(idx)}
              aria-label={`Ders ${idx + 1}: ${item.title}`}
              style={{
                backgroundColor: isCurrent
                  ? palette.accentBg
                  : isPast
                    ? palette.iconAccent
                    : palette.surfaceSubtleBg,
                opacity: isPast ? 0.55 : 1,
              }}
              className="h-2.5 rounded-full cursor-pointer transition-opacity hover:opacity-90"
            />
          );
        })}
      </div>

      {/* Instruction Card */}
      <section
        style={{
          backgroundColor: palette.surfaceBg,
          borderColor: palette.border,
        }}
        className="rounded-2xl border p-5 sm:p-6 space-y-3"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div style={{ color: palette.iconAccent }} className="text-xs font-semibold mb-1">
              Adım {lesson.id}
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold">{lesson.title}</h1>
          </div>
          {stepDone && (
            <CheckCircle2 style={{ color: palette.colors.green.bg }} className="w-6 h-6 shrink-0" />
          )}
        </div>

        <p className="text-base leading-relaxed font-medium">{lesson.goal}</p>

        <div
          style={{
            backgroundColor: palette.surfaceSubtleBg,
            color: palette.textSecondary,
          }}
          className="rounded-xl px-4 py-2.5 text-xs sm:text-sm flex items-center gap-2.5"
        >
          <HelpCircle style={{ color: palette.iconAccent }} className="w-4 h-4 shrink-0" />
          <span>{lesson.tip}</span>
        </div>
      </section>

      {/* Interactive Practice Board */}
      <section
        style={{
          backgroundColor: palette.surfaceBg,
          borderColor: palette.border,
        }}
        className="rounded-2xl border p-5 sm:p-7 space-y-6"
      >
        {/* Contextual Mini Opponent Info for Steps 3 & 4 */}
        {stepIndex === 2 && (
          <div className="flex items-center justify-between gap-3 text-xs sm:text-sm pb-3 border-b" style={{ borderColor: palette.border }}>
            <span>
              Sıradaki: <strong>Ayşe (1 kart)</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: palette.iconAccent }}>
              {step3Direction === 1 ? <RotateCw className="w-4 h-4" /> : <RotateCcw className="w-4 h-4" />}
              <span>{step3Direction === 1 ? 'Saat Yönü' : 'Ters Yön'}</span>
            </span>
            <span>
              Sonraki: <strong>Mehmet (4 kart)</strong>
            </span>
          </div>
        )}

        {stepIndex === 3 && (
          <div className="flex items-center justify-between text-xs sm:text-sm pb-3 border-b" style={{ borderColor: palette.border }}>
            <span>Sıradaki Rakip: <strong>Bot 1</strong></span>
            <span className="font-mono-tabular font-bold" style={{ color: palette.iconAccent }}>
              Elindeki Kart: {step4BotCards}
            </span>
          </div>
        )}

        {/* Center Cards */}
        <div className="flex items-center justify-center gap-6 sm:gap-10 py-2">
          {/* Draw Pile (interactive in Step 2) */}
          <div className="flex flex-col items-center gap-2">
            <UnoCardView
              faceDown
              palette={palette}
              showSymbols={showSymbols}
              size="lg"
              onClick={stepIndex === 1 && !step2Drawn ? handleStep2Draw : undefined}
              ariaLabel="Desteden kart çek"
            />
            <span style={{ color: palette.textSecondary }} className="text-xs font-medium">
              {stepIndex === 1 && !step2Drawn ? 'Buraya Dokun' : 'Çekme Destesi'}
            </span>
          </div>

          {/* Active Color Badge in Step 5 */}
          {stepIndex === 4 && (
            <div className="flex flex-col items-center gap-2">
              <div
                style={{
                  backgroundColor: palette.colors[step5ActiveColor].bg,
                  borderColor: palette.colors[step5ActiveColor].border,
                  color: palette.colors[step5ActiveColor].textOnCard,
                }}
                className="w-12 h-12 rounded-xl border-2 flex items-center justify-center text-xl font-bold"
              >
                {showSymbols ? palette.colors[step5ActiveColor].symbol : ''}
              </div>
              <span className="text-xs font-semibold">{palette.colors[step5ActiveColor].label}</span>
            </div>
          )}

          {/* Top Discard Card */}
          <div className="flex flex-col items-center gap-2">
            <UnoCardView
              card={
                stepIndex === 0
                  ? step1Top
                  : stepIndex === 1
                    ? step2Played
                      ? step2DrawnCard
                      : { id: 'l2_top', color: 'red', value: '7' }
                    : stepIndex === 2
                      ? step3Played ?? { id: 'l3_top', color: 'green', value: '2' }
                      : stepIndex === 3
                        ? stepDone
                          ? { id: 'l4_top_done', color: 'yellow', value: 'draw2' }
                          : { id: 'l4_top', color: 'yellow', value: '6' }
                        : stepIndex === 4
                          ? stepDone
                            ? { id: 'l5_top_done', color: 'wild', value: 'wild' }
                            : { id: 'l5_top', color: 'red', value: '8' }
                          : step6Played
                            ? { id: 'l6_top_done', color: 'blue', value: '3' }
                            : { id: 'l6_top', color: 'blue', value: '9' }
              }
              palette={palette}
              showSymbols={showSymbols}
              size="lg"
            />
            <span style={{ color: palette.textSecondary }} className="text-xs font-medium">
              Ortadaki Kart
            </span>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            style={{
              backgroundColor: isFeedbackPositive
                ? palette.colors.green.badgeBg
                : palette.colors.yellow.badgeBg,
              color: isFeedbackPositive
                ? palette.colors.green.badgeText
                : palette.colors.yellow.badgeText,
            }}
            className="rounded-xl px-4 py-3 text-sm font-medium text-center"
          >
            {feedback}
          </div>
        )}

        {/* Practice Hand */}
        <div
          style={{ borderColor: palette.border }}
          className="border-t pt-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold">Senin Elin</span>
            {stepIndex === 5 && (
              <button
                type="button"
                onClick={handleStep6Uno}
                disabled={step6SaidUno || stepDone}
                style={{
                  backgroundColor: step6SaidUno ? palette.surfaceSubtleBg : palette.colors.red.bg,
                  color: step6SaidUno ? palette.textSecondary : palette.colors.red.textOnCard,
                }}
                className="px-5 py-2.5 rounded-xl text-sm font-extrabold tracking-wide cursor-pointer disabled:opacity-60"
              >
                {step6SaidUno ? 'UNO Denildi ✓' : 'UNO!'}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            {stepIndex === 0 &&
              step1Hand.map((card) => (
                <UnoCardView
                  key={card.id}
                  card={card}
                  palette={palette}
                  showSymbols={showSymbols}
                  playable={!stepDone && (card.color === 'blue' || card.value === '5')}
                  size="lg"
                  onClick={() => handleStep1Card(card)}
                />
              ))}

            {stepIndex === 1 &&
              step2Hand.map((card) => (
                <UnoCardView
                  key={card.id}
                  card={card}
                  palette={palette}
                  showSymbols={showSymbols}
                  playable={!stepDone && step2Drawn && card.id === step2DrawnCard.id}
                  size="lg"
                  onClick={() => handleStep2Card(card)}
                />
              ))}

            {stepIndex === 2 &&
              step3Hand.map((card) => (
                <UnoCardView
                  key={card.id}
                  card={card}
                  palette={palette}
                  showSymbols={showSymbols}
                  playable={!stepDone && card.color === 'green'}
                  size="lg"
                  onClick={() => handleStep3Card(card)}
                />
              ))}

            {stepIndex === 3 &&
              step4Hand.map((card) => (
                <UnoCardView
                  key={card.id}
                  card={card}
                  palette={palette}
                  showSymbols={showSymbols}
                  playable={!stepDone && card.value === 'draw2'}
                  size="lg"
                  onClick={() => handleStep4Card(card)}
                />
              ))}

            {stepIndex === 4 &&
              step5Hand.map((card) => (
                <UnoCardView
                  key={card.id}
                  card={card}
                  palette={palette}
                  showSymbols={showSymbols}
                  playable={!stepDone && card.color === 'wild'}
                  size="lg"
                  onClick={() => handleStep5Card(card)}
                />
              ))}

            {stepIndex === 5 &&
              (step6Played ? [step6Hand[1]] : step6Hand).map((card) => (
                <UnoCardView
                  key={card.id}
                  card={card}
                  palette={palette}
                  showSymbols={showSymbols}
                  playable={!stepDone && step6SaidUno && card.color === 'blue'}
                  size="lg"
                  onClick={() => handleStep6Card(card)}
                />
              ))}
          </div>
        </div>

        {/* Navigation Footer */}
        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => goToStep(stepIndex - 1)}
            style={{
              borderColor: palette.border,
              color: palette.textPrimary,
            }}
            className="px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-35"
          >
            Önceki Ders
          </button>

          {allCompleted ? (
            <button
              type="button"
              onClick={onStartPracticeBotMatch}
              style={{
                backgroundColor: palette.accentBg,
                color: palette.accentText,
              }}
              className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer hover:opacity-90"
            >
              <Award className="w-4 h-4" />
              <span>Öğrendim, Kolay Botla Oyna!</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              style={{
                backgroundColor: stepDone ? palette.accentBg : palette.surfaceSubtleBg,
                color: stepDone ? palette.accentText : palette.textPrimary,
              }}
              className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer hover:opacity-90"
            >
              <span>{stepDone ? 'Sonraki Ders' : 'Dersi Atla'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </section>

      {/* Wild Color Picker for Step 5 */}
      {step5PickingColor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Aktif rengi seçin"
        >
          <div
            style={{
              backgroundColor: palette.surfaceBg,
              borderColor: palette.border,
              color: palette.textPrimary,
            }}
            className="w-full max-w-sm rounded-2xl border p-6 shadow-xl"
          >
            <h3 className="font-display text-lg font-bold mb-1">Yeni Rengi Seç</h3>
            <p style={{ color: palette.textSecondary }} className="text-xs mb-4">
              Elinde iki tane Yeşil kart var; Yeşil seçmek işini kolaylaştırır!
            </p>
            <div className="grid grid-cols-2 gap-3">
              {COLOR_ORDER.map((c) => {
                const token = palette.colors[c];
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => handleStep5PickColor(c)}
                    style={{
                      backgroundColor: token.bg,
                      borderColor: token.border,
                      color: token.textOnCard,
                    }}
                    className="py-4 px-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.02] transition-transform"
                  >
                    {showSymbols && <span className="text-base">{token.symbol}</span>}
                    <span>{token.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
