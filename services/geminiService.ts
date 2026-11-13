
import { auth, functionsBaseUrl } from "./firebase";
import { timeoutSignal, isTimeoutError } from './timeoutSignal';
import {
  saveAngleMinerResult,
  saveTestLabResult,
  saveConversionDoctorResult,
  saveWorkflowRun,
  saveGenericAnalysis,
  createNotification
} from "./persistenceService";
import { AngleMinerResults, TestLabResults, AuditResult, MarketingAngle, TestLabVariant, ToolAnalysisResult, ResultItem, Scope } from "../types";
import { appCheckHeader } from './appCheck';
import { t } from '../i18n/core';

export const MAX_INPUT_CHARS = 12000;

export const getFeatureMetrics = () => {
  return {
    AngleMiner: { circuitState: 'CLOSED', consecutiveFailures: 0 },
    TestLab: { circuitState: 'CLOSED', consecutiveFailures: 0 },
    ConversionDoctor: { circuitState: 'CLOSED', consecutiveFailures: 0 },
    Workflow: { circuitState: 'CLOSED', consecutiveFailures: 0 }
  };
};

export const SystemContracts: Record<string, { 
  inputValidator: (input: any) => void; 
  outputValidator: (output: any) => void; 
}> = {
  AngleMiner: {
    inputValidator: (input: any) => { if (!input) throw new Error("Invalid Input"); },
    outputValidator: (output: any) => { if (!output || !Array.isArray(output.angles)) throw new Error("Invalid Output Schema"); }
  },
  TestLab: {
    inputValidator: (input: any) => { if (!input) throw new Error("Invalid Input"); },
    outputValidator: (output: any) => { if (!output || !Array.isArray(output.variants)) throw new Error("Invalid Output Schema"); }
  },
  ConversionDoctor: {
    inputValidator: (input: any) => { if (!input) throw new Error("Invalid Input"); },
    outputValidator: (output: any) => { if (!output || typeof output.score !== 'number') throw new Error("Invalid Output Schema"); }
  },
  Workflow: {
    inputValidator: (input: any) => { if (!input) throw new Error("Invalid Input"); },
    outputValidator: (output: any) => { if (!output || !output.headline) throw new Error("Invalid Output Schema"); }
  }
};

const wait = (ms: number) => new Promise(res => setTimeout(res, ms));

// Analysis runs synchronously on the Firebase `executeAnalysis` HTTP function,
// which owns auth, admin/maintenance gating, rate-limiting, token billing
// (deduct + auto-refund on failure), Gemini execution, and audit logging.
// We issue one authenticated POST and surface the server's error message
// verbatim so the UI error-classifiers (rate limit / maintenance / network)
// and "no tokens deducted" messaging keep working.
// Must stay ABOVE executeAnalysis's own 300s timeout (functions/src/index.ts). This browser is what
// persists the result, so if it gave up first the server could still finish, bill the run, and leave the
// caller with nothing saved. At 70s it sat below even the old 60s server limit, which is why a
// gemini-2.5-pro analysis taking ~55s was so close to failing from both ends at once.
const ANALYSIS_TIMEOUT_MS = 310000;

/** The server's full envelope. Only Conversion Doctor needs more than `result` (see auditConversion). */
interface JobEnvelope { result: any; fetchedUrl: string | null; }

/**
 * Runs a History save for a result the server has already produced and billed. A rejected write
 * used to propagate to the page's catch, which rendered the failure state with "No tokens were
 * deducted" - false - and dropped the result. The result is now returned regardless, carrying
 * `saveError` so the page can show it while still showing the analysis.
 */
const persistOrFlag = async <T extends { saveError?: string }>(result: T, save: () => Promise<any>): Promise<any> => {
  try {
    return await save();
  } catch (e: any) {
    console.error('History save failed (result kept):', e);
    result.saveError = e?.message || 'the record could not be written';
    return null;
  }
};

const executeAsyncJobWithMeta = async (module: string, input: any, scope?: Scope): Promise<JobEnvelope> => {
  const user = auth.currentUser;
  if (!user) throw new Error(t('ERR_AUTH_REQUIRED: User must be logged in.'));

  const token = await user.getIdToken();
  /* Attestation rides alongside the ID token, never instead of it: one says which account
     this is, the other says which app it came from. An empty object when App Check is not
     configured or could not produce a token — see the note in services/appCheck.ts about
     failing open. */
  const attestation = await appCheckHeader();

  let res: Response;
  try {
    res = await fetch(`${functionsBaseUrl}/executeAnalysis`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
        ...attestation,
      },
      // `scope` lets the server bill the workspace owner's pooled wallet for team analyses.
      body: JSON.stringify({ module, input, scope: scope || null }),
      // Guarded: AbortSignal.timeout is missing on Safari < 16 and threw before the request.
      signal: timeoutSignal(ANALYSIS_TIMEOUT_MS)
    });
  } catch (e: any) {
    if (isTimeoutError(e)) {
      throw new Error(t('Network timeout: the analysis took too long to respond. Please check your connection and try again.'));
    }
    throw new Error(t('Network error: failed to reach the analysis engine. {detail}', { detail: e.message || '' }).trim());
  }

  let data: any = null;
  try {
    data = await res.json();
  } catch {
    throw new Error(t('Analysis failed (HTTP {status}). Received an unreadable response from the analysis engine.', { status: res.status }));
  }

  if (!res.ok || data?.error) {
    const msg = data?.error?.message || t('Analysis failed (HTTP {status}).', { status: res.status });
    throw new Error(msg);
  }

  if (data.result === undefined || data.result === null) {
    throw new Error(t('Analysis completed but returned no result.'));
  }

  return { result: data.result, fetchedUrl: typeof data.fetchedUrl === 'string' ? data.fetchedUrl : null };
};

const executeAsyncJob = async (module: string, input: any, scope?: Scope): Promise<any> =>
  (await executeAsyncJobWithMeta(module, input, scope)).result;

export const analyzeMarketingAngle = async (params: any, userId?: string) => {
  SystemContracts.AngleMiner.inputValidator(params);
  const result = await executeAsyncJob('AngleMiner_Generate', params);
  SystemContracts.AngleMiner.outputValidator(result);
  if (userId) await persistOrFlag(result, () => saveAngleMinerResult(userId, params.product, params.industry, params.target, result));
  return result;
};

export const improveAngle = async (text: string, userId?: string) => {
  return await executeAsyncJob('AngleMiner_Improve', text);
};

export const runTestLabComparison = async (type: string, variants: string[], userId?: string, extra?: Record<string, string>) => {
  SystemContracts.TestLab.inputValidator({ type, variants });
  const result = await executeAsyncJob('TestLab_Simulation', { type, variants, ...(extra || {}) });
  SystemContracts.TestLab.outputValidator(result);
  if (userId) await persistOrFlag(result, () => saveTestLabResult(userId, type, variants, result));
  return result;
};

export const auditConversion = async (input: string, context: string, userId?: string, extra?: Record<string, string>) => {
  SystemContracts.ConversionDoctor.inputValidator({ input, context });
  const { result, fetchedUrl } = await executeAsyncJobWithMeta('ConversionDoctor_Audit', { input, context, ...(extra || {}) });
  SystemContracts.ConversionDoctor.outputValidator(result);
  // Only the server knows whether a page was actually read, and which URL it ended on after redirects.
  // The report used to be labelled with whatever the user typed, which stamped a real URL onto an
  // audit of nothing. `auditedUrl` now means "we fetched this", so it is set here or not at all.
  const audited = fetchedUrl ? { ...result, auditedUrl: fetchedUrl } : result;
  if (userId) await persistOrFlag(audited, () => saveConversionDoctorResult(userId, input, result.score, audited));
  return audited;
};

export const improveWorkflowAssets = async (angle: string, issues: string[], userId?: string, testScore?: number, auditScore?: number) => {
  const result = await executeAsyncJob('Workflow_ImproveAssets', { angle, issues });
  SystemContracts.Workflow.outputValidator(result);
  if (userId) await persistOrFlag(result, () => saveWorkflowRun(userId, angle, testScore || 0, auditScore || 0, result));
  return result;
};

// --- GENERIC ANALYSIS TOOLS (PRD §14–22) ---
// All §14–22 tools share the ToolAnalysisResult shape and route through the same
// job pipeline as the existing tools. `module` selects the server-side prompt.
export const runToolAnalysis = async (
  module: string,
  inputs: Record<string, string>,
  userId?: string,
  contextText?: string,
  scope?: Scope
): Promise<ToolAnalysisResult> => {
  if (!inputs || Object.keys(inputs).length === 0) throw new Error("Invalid Input");
  // Connected-ecosystem wiring: a related prior analysis is injected as `_context`,
  // which the server prompt builders treat as background, not raw input.
  const payload = contextText ? { ...inputs, _context: contextText } : inputs;
  const raw = await executeAsyncJob(module, payload, scope);

  // Defensive normalization — server may return strings OR structured {insight, evidence, action}
  // items (and older saved results are plain strings). Coerce both into ResultItem.
  const normalizeItem = (i: any): ResultItem | null => {
    if (typeof i === 'string') { const t = i.trim(); return t || null; }
    if (i && typeof i === 'object') {
      const insight = String(i.insight || i.point || i.text || i.title || '').trim();
      if (!insight) return null;
      const evidence = String(i.evidence || i.why || i.reason || i.rationale || '').trim();
      const action = String(i.action || i.recommendation || i.next || i.do || '').trim();
      return { insight, ...(evidence ? { evidence } : {}), ...(action ? { action } : {}) };
    }
    return null;
  };

  const result: ToolAnalysisResult = {
    score: typeof raw?.score === 'number' ? raw.score : undefined,
    verdict: typeof raw?.verdict === 'string' ? raw.verdict : undefined,
    summary: typeof raw?.summary === 'string' ? raw.summary : '',
    sections: Array.isArray(raw?.sections)
      ? raw.sections
          .map((s: any) => ({
            title: typeof s?.title === 'string' ? s.title : t('Section'),
            items: Array.isArray(s?.items)
              ? s.items.map(normalizeItem).filter((x: ResultItem | null): x is ResultItem => x !== null)
              : []
          }))
          .filter((s: any) => s.items.length > 0)
      : []
  };

  if (!result.summary && result.sections.length === 0) {
    throw new Error("Invalid Output Schema");
  }

  if (userId) {
    const saved = await persistOrFlag(result, () => saveGenericAnalysis(userId, module, inputs, result, scope));
    if (saved && (saved as any).id) result.savedId = (saved as any).id;
    // §39 Analysis notification (best-effort).
    createNotification(userId, 'Analysis', 'Analysis complete', `Your ${module.replace(/_.*/, '')} analysis is ready to view.`);
  }
  return result;
};
