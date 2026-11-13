// Shared guided-analysis components (Section 1). Used by ToolPage (the 10 generic tools) and the
// bespoke tool pages so every tool presents the same experience: an expected-outcome panel, a
// pre-submission analysis preview, and a staged Queued → Running → Completed progress indicator.

import React from 'react';
import { Badge } from './UI';
import { useT } from '../i18n/react';
import { getScoreBand } from '../services/scoreBands';

// How long a run may take before RunProgress shows the "taking longer than usual" notice. The pages
// advertise "30–60 s" (Workflow: per step), so the notice must not fire before that estimate has
// elapsed; the previous 8–10 s timers flagged perfectly normal runs as slow.
export const TAKING_LONG_MS = 45_000;

// Dark panel summarizing what the analysis produces + how long it takes. Sits on the dark page,
// above the white input/result cards.
export const ExpectedOutcome: React.FC<{
  outcomes: string[];
  estimatedTime?: string;
  analyzes?: string;
}> = ({ outcomes, estimatedTime, analyzes }) => {
  const { t } = useT();
  return (
  <div className="bg-[#121212] border border-gray-900 rounded-2xl p-6 sm:p-8">
    <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t('What this analysis generates')}</p>
      {estimatedTime && <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t('Est. {time}', { time: estimatedTime })}</span>}
    </div>
    {analyzes && <p className="text-sm text-gray-400 font-medium leading-relaxed mb-6">{analyzes}</p>}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {outcomes.map((o) => (
        <div key={o} className="flex items-center gap-3">
          <span className="w-1.5 h-1.5 rounded-full bg-[#FF0000] shrink-0" />
          <span className="text-sm font-medium text-gray-200">{t(o)}</span>
        </div>
      ))}
    </div>
  </div>
  );
};

// Pre-submission summary shown inside the input card, just above the run button.
export const AnalysisPreview: React.FC<{
  inputs: { label: string; value: string }[];
  analysisType: string;
  deliverables: number;
  cost: number;
}> = ({ inputs, analysisType, deliverables, cost }) => {
  const { t, tp } = useT();
  const filled = inputs.filter((i) => i.value && i.value.trim().length > 0);
  return (
    <div className="mb-8 p-6 rounded-2xl bg-gray-50 border border-gray-100">
      <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-4">{t('Analysis Preview')}</p>
      <div className="space-y-2 mb-5">
        {filled.length === 0 ? (
          <p className="text-xs text-gray-500 font-medium">{t('Fill in the inputs to preview your analysis.')}</p>
        ) : filled.slice(0, 5).map((i) => (
          // Stacks on mobile; fixed label column from `sm` up. The label needs a width of its own: as a
          // flex child with `min-w-0` it shrank below its own text in a narrow card, and because
          // `tracking-widest` uppercase words cannot break, the text overflowed its box and painted on
          // top of the value. `w-36 shrink-0` is safe where a bare `shrink-0` was not - the width is
          // fixed rather than max-content, so a long label wraps inside 9rem instead of widening the row.
          // Deliberately plain utilities, no arbitrary values, so the classes cannot go missing.
          <div key={i.label} className="flex flex-col gap-1 text-xs sm:flex-row sm:items-baseline sm:gap-4">
            <span className="font-bold text-gray-500 uppercase tracking-widest break-words sm:w-36 sm:shrink-0">{t(i.label)}</span>
            <span className="text-gray-600 font-medium truncate sm:flex-1 sm:text-right">{i.value}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-gray-100 text-[10px] font-bold uppercase tracking-widest text-gray-500 tabular-nums">
        <span>{t('{type} • {n} deliverables', { type: analysisType, n: deliverables })}</span>
        <span className="text-[#0B0B0B]">{tp('{n} Token', '{n} Tokens', cost)}</span>
      </div>
    </div>
  );
};

/*
 * The result panel before a first run. It was a tall white card saying only "Your analysis will
 * appear here", which on desktop sat empty beside the form. It now shows the shape of the report:
 * each section by name with a placeholder bar, so the column is a preview rather than a blank.
 */
export const ResultOutline: React.FC<{ sections: string[] }> = ({ sections }) => {
  const { t } = useT();
  return (
  <div className="paper bg-white rounded-2xl border border-gray-100 p-6 sm:p-8" aria-label={t('Your report will include')}>
    <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-1">{t('Your report')}</p>
    <p className="text-sm text-gray-600 font-medium mb-6">{t('Fill in the inputs and run the tool. The report comes back in these sections:')}</p>
    <ol className="space-y-5">
      {sections.slice(0, 6).map((s, i) => (
        <li key={s} className="flex items-start gap-4">
          <span className="text-[10px] font-bold text-gray-500 tabular-nums w-5 shrink-0 pt-0.5">{String(i + 1).padStart(2, '0')}</span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-widest text-[#0B0B0B] mb-2">{t(s)}</p>
            <div aria-hidden="true" className="space-y-1.5">
              <div className="h-2 rounded-full bg-gray-100 w-full" />
              <div className="h-2 rounded-full bg-gray-100" style={{ width: `${70 - i * 6}%` }} />
            </div>
          </div>
        </li>
      ))}
    </ol>
  </div>
  );
};

export type RunStage = 'queued' | 'running' | 'completed';

// Staged progress indicator (replaces a bare spinner during a run).
export const RunProgress: React.FC<{ stage: RunStage; isTakingLong?: boolean }> = ({ stage, isTakingLong }) => {
  const { t } = useT();
  const steps: RunStage[] = ['queued', 'running', 'completed'];
  const labels: Record<RunStage, string> = { queued: t('Queued'), running: t('Running'), completed: t('Completed') };
  const idx = steps.indexOf(stage);
  return (
    <div className="py-20 flex flex-col items-center animate-in fade-in duration-500">
      <div className="flex items-center gap-2 mb-8">
        {steps.map((s, i) => (
          <React.Fragment key={s}>
            <div className="flex flex-col items-center gap-2">
              <div className={`w-3 h-3 rounded-full transition-colors ${i < idx ? 'bg-green-500' : i === idx ? 'bg-[#FF0000] animate-pulse' : 'bg-gray-200'}`} />
              <span className={`text-[9px] font-bold uppercase tracking-widest ${i <= idx ? 'text-gray-500' : 'text-gray-300'}`}>{labels[s]}</span>
            </div>
            {i < steps.length - 1 && <div className={`w-12 h-[2px] -mt-5 ${i < idx ? 'bg-green-500' : 'bg-gray-200'}`} />}
          </React.Fragment>
        ))}
      </div>
      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
        {stage === 'queued' ? t('Preparing analysis…') : stage === 'running' ? t('Running deep analysis…') : t('Analysis complete')}
      </p>
      {isTakingLong && stage === 'running' && (
        <p className="mt-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest animate-in fade-in">{t('This is taking longer than usual. Still working…')}</p>
      )}
    </div>
  );
};

// Helper text under a field. Pass it as the Input `hint` (optionally followed by a CharCounter) instead
// of the old `-mt-4 mb-6` paragraph that fought the field's own bottom margin.
export const FieldHint: React.FC<{ children?: React.ReactNode; example?: string; className?: string }> = ({ children, example, className = '' }) => {
  const { t } = useT();
  return (
  <span className={`block text-[11px] font-medium text-gray-600 leading-relaxed ${className}`}>
    {children}
    {example ? <span className="text-gray-500"> {t('e.g. {example}', { example })}</span> : null}
  </span>
  );
};

// Character counter for text inputs. A small right-aligned line so it can be passed as the Input `hint`,
// alone or after a FieldHint.

/**
 * THE EXAMPLE NOTICE (GTM part 03 §4, E03).
 *
 * Prefilled fields that do not announce themselves are a trap: somebody presses Run,
 * spends real tokens, and gets a careful audit of a company that does not exist. The
 * notice is not decoration — it is the thing that makes prefilling honest, so it sits
 * above the form, says what the inputs are, and offers one control to empty them.
 */
export const ExampleNotice: React.FC<{ toolLabel: string; onClear: () => void }> = ({ toolLabel, onClear }) => {
  const { t } = useT();
  return (
  <div className="mb-8 rounded-2xl border border-[#FF0000]/20 bg-[#FF0000]/[0.04] p-5">
    <p className="text-[10px] font-bold uppercase tracking-widest text-[#E00000] mb-2">{t('Example inputs')}</p>
    <p className="text-sm text-gray-600 leading-relaxed">
      {t('These are made-up inputs, filled in so you can see what {toolLabel} returns without writing a brief first. Run them as they are to see the shape of a result, or replace them with your own — the score only means something about work you actually own.', { toolLabel })}
    </p>
    <button
      type="button"
      onClick={onClear}
      className="mt-3 text-[11px] font-bold text-gray-500 hover:text-[#0B0B0B] uppercase tracking-widest transition-colors"
    >
      {t('Clear and start blank')}
    </button>
  </div>
  );
};

export const CharCounter: React.FC<{ value: string; max: number }> = ({ value, max }) => (
  <span className={`block text-right text-[10px] font-bold uppercase tracking-widest tabular-nums ${value.length > max ? 'text-[#E00000]' : 'text-gray-500'}`}>
    {value.length} / {max}
  </span>
);

// Score band pill for scored results. One band-to-tone mapping so every tool colours bands the same way.
export const ScoreBandBadge: React.FC<{ score: number; className?: string }> = ({ score, className }) => {
  const { t } = useT();
  const { band } = getScoreBand(score);
  const tone = band === 'Critical' ? 'red' : band === 'Weak' || band === 'Average' ? 'yellow' : 'green';
  return <Badge tone={tone} className={className}>{t(band)}</Badge>;
};
