// Transactional email templates. Each returns { subject, html } for a typed data object and renders
// through the shared branded layout. Dispatched by key via EMAIL_TEMPLATES (see send.ts / triggers).
//
// Every string a recipient reads goes through et('…') (see ./i18n.ts): the English text is the key, a
// missing translation sends English, {placeholders} are filled after translation. Values passed as
// placeholders keep exactly the escaping they had before (esc(), span(), money()).

import {
  renderEmail, button, sectionHeading, paragraph, featureRows, steps, checklist, callout,
  metaTable, balanceCard, codeBlock, divider, FOOTER_LINKS, SITE_URL, RED, esc,
} from './layout';
import { emailT, emsg, Et } from './i18n';

export interface RenderedEmail { subject: string; html: string; }
/* Amounts are MAJOR units here (19, 9900). Naira is shown whole, as Nigerians read prices. */
const money = (n: number, currency = 'USD') =>
  String(currency).toUpperCase() === 'NGN'
    ? `₦${Math.round(Number(n) || 0).toLocaleString('en-US')}`
    : `$${(Number(n) || 0).toFixed(2)}`;
const span = (t: string) => `<span style="color:#ff5a5a;">${esc(t)}</span>`;

/** The footer every lifecycle email carries. One place, so none of them can forget it. */
const lifecycleFooter = (d: { unsubUrl?: string }, et: Et) => ({
  footerLinks: d.unsubUrl ? [...FOOTER_LINKS, { label: 'Unsubscribe', href: d.unsubUrl }] : FOOTER_LINKS,
  footerNote: et("You're receiving this because you created an account at marketbrainos.app. One click unsubscribes you from onboarding and tips; receipts and security emails keep coming."),
});

// ---- TIER 1 -----------------------------------------------------------------------------------

const welcome = (d: { firstName?: string; verifyUrl?: string; monthlyTokens?: number; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  const tokens = d.monthlyTokens ?? 20;
  return {
    subject: et('Welcome to MarketBrain OS'),
    html: renderEmail({
      lang: d.lang,
      preheader: et("Welcome to MarketBrain OS — you've got {tokens} tokens to validate your first idea.", { tokens }),
      tag: et('Welcome'),
      heading: d.firstName ? et('Welcome aboard, {name}.', { name: esc(d.firstName) }) : et('Welcome aboard.'),
      heroSubtext: et("You just added an always-on strategic intelligence layer to your marketing. Let's turn your first idea into a scored, validated decision."),
      body:
        paragraph(et('MarketBrain OS reviews your marketing <em>before</em> you spend — scoring angles, auditing funnels from a live URL, and comparing your variants against conversion-copywriting principles. Your account starts with <strong>{tokens} free tokens</strong> to try every tool. Upgrade or top up when you need more.', { tokens })) +
        (d.verifyUrl ? callout(et('Please confirm your email to secure your account. <a href="{url}" style="color:{color};font-weight:700;">Verify your email &rarr;</a>', { url: d.verifyUrl, color: RED }), et('One quick thing')) : '') +
        button(et('Run your first analysis →'), `${SITE_URL}/strategy-lab`, et('Takes ~60 seconds · costs 3–6 tokens per run')) +
        sectionHeading(et('What you can do today')) +
        featureRows([
          { icon: '🎯', title: et('Validate strategy'), desc: et('Pressure-test any idea, offer, or expansion and get a 0–100 verdict before you commit.') },
          { icon: '🩺', title: et('Audit funnels'), desc: et('Diagnose a landing page or funnel for the exact friction costing you conversions.') },
          { icon: '⚡', title: et('Compare variants'), desc: et('Put 2–5 headlines or ads side by side and see which is strongest, and why, before a dollar of spend.') },
        ]) +
        sectionHeading(et('Get started in 3 steps')) +
        steps([
          et('<b>Pick a tool</b> — Strategy Lab is the fastest way to see the full result format.'),
          et('<b>Describe your idea</b> — the more context you give, the sharper the intelligence.'),
          et('<b>Read &amp; act</b> — get an executive summary, findings, risks, and a concrete action plan.'),
        ]) +
        callout(et('Chain tools together — feed a saved Audience Intelligence result into Messaging Analyzer to write copy grounded in real personas.'), et('Tip')),
      footerLinks: FOOTER_LINKS,
      footerNote: et("You're receiving this because you created an account at marketbrainos.app."),
    }),
  };
};

const verifyEmail = (d: { verifyUrl: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Confirm your email address'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Confirm your email to secure your MarketBrain OS account.'),
      tag: et('Verify email'),
      heading: et('Confirm your email address.'),
      heroSubtext: et('One click secures your account and unlocks everything MarketBrain OS can do.'),
      body:
        paragraph(et('Please confirm this is your email address. This link is valid for a limited time and can only be used once.')) +
        button(et('Verify my email →'), d.verifyUrl) +
        divider() +
        paragraph('<span style="font-size:13px;color:#8a8a8a;">' + et('If the button doesn\'t work, copy this link:<br><span style="color:{color};">{url}</span>', { color: RED, url: esc(d.verifyUrl) }) + '</span>') +
        paragraph('<span style="font-size:13px;color:#8a8a8a;">' + et('If you didn\'t create a MarketBrain OS account, you can safely ignore this email.') + '</span>'),
      footerNote: et('Security is important to us — we never ask for your password by email.'),
    }),
  };
};

const passwordReset = (d: { resetUrl: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Reset your MarketBrain OS password'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Reset your password — this link expires soon.'),
      tag: et('Password reset'),
      heading: et('Reset your password.'),
      heroSubtext: et('We received a request to reset the password on your account.'),
      body:
        paragraph(et('Click below to choose a new password. For your security, this link expires in one hour and can only be used once.')) +
        button(et('Reset my password →'), d.resetUrl) +
        divider() +
        paragraph('<span style="font-size:13px;color:#8a8a8a;">' + et('If the button doesn\'t work, copy this link:<br><span style="color:{color};">{url}</span>', { color: RED, url: esc(d.resetUrl) }) + '</span>') +
        callout(et("If you didn't request this, no action is needed — your password stays the same. Consider reviewing your account security if you're concerned."), et('Didn’t request this?')),
      footerNote: et('We will never ask for your password or payment details by email.'),
    }),
  };
};

const passwordChanged = (d: { firstName?: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Your password was changed'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Your MarketBrain OS password was just changed.'),
      tag: et('Security'),
      heading: et('Your password was changed.'),
      heroSubtext: d.firstName
        ? et('This is a confirmation that the password on your account was updated, {name}.', { name: d.firstName })
        : et('This is a confirmation that the password on your account was updated.'),
      body:
        paragraph(et('If this was you, no further action is needed.')) +
        callout(et('If you did <b>not</b> make this change, reset your password immediately and contact us. <a href="{url}" style="color:{color};font-weight:700;">Get help &rarr;</a>', { url: `${SITE_URL}/support`, color: RED }), et('Wasn’t you?')) +
        button(et('Go to your account →'), `${SITE_URL}/settings`),
      footerNote: et('You received this security notification to help keep your account safe.'),
    }),
  };
};

const memberInvite = (d: { inviterEmail: string; containerName: string; containerType: string; roleLabel: string; acceptUrl: string; capabilities?: string[]; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et("You're invited to join {name} on MarketBrain OS", { name: d.containerName }),
    html: renderEmail({
      lang: d.lang,
      preheader: et('{inviter} invited you to {name} on MarketBrain OS.', { inviter: d.inviterEmail, name: d.containerName }),
      tag: et('Invitation'),
      heading: et("You're invited to join {name}.", { name: span(d.containerName) }),
      heroSubtext: et('{inviter} has invited you to collaborate as a {role}.', { inviter: d.inviterEmail, role: d.roleLabel }),
      body:
        paragraph(d.containerType === 'agency'
          ? et('{name} runs its marketing intelligence on MarketBrain OS — shared analyses, client workspaces, and a pooled token budget, all in one place.', { name: esc(d.containerName) })
          : et('{name} runs its marketing intelligence on MarketBrain OS — shared analyses, reports, and a pooled token budget, all in one place.', { name: esc(d.containerName) })) +
        button(et('Accept invitation →'), d.acceptUrl, et('This invitation expires in 7 days.')) +
        sectionHeading(et("As a {role}, you'll be able to", { role: d.roleLabel })) +
        checklist(d.capabilities && d.capabilities.length ? d.capabilities : [
          et('Run analyses within the shared workspace'),
          et('Access shared reports and the intelligence library'),
          et('Draw from your allocated token budget — no personal billing required'),
        ]) +
        callout(et('<b>New to MarketBrain OS?</b> It\'s the pre-spend review for marketing decisions: it scores ideas, copy, funnels and campaigns and returns ranked fixes, before you spend. <a href="{url}" style="color:{color};">Take the quick tour</a>.', { url: `${SITE_URL}/documentation`, color: RED }), et('First time here?')) +
        divider() +
        paragraph("<span style='font-size:13px;color:#8a8a8a;'>" + et("If you weren't expecting this, you can safely ignore it — no account is created until you accept.") + '</span>'),
      footerNote: et("If the button doesn't work, paste this link: {url}", { url: esc(d.acceptUrl) }),
    }),
  };
};

const memberAdded = (d: { containerName: string; tempPassword: string; roleLabel: string; email: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et("You've been added to {name} on MarketBrain OS", { name: d.containerName }),
    html: renderEmail({
      lang: d.lang,
      preheader: et('An account was created for you on {name}.', { name: d.containerName }),
      tag: et('Account created'),
      heading: et("You've been added to {name}.", { name: span(d.containerName) }),
      heroSubtext: et('An account was created for you as a {role}. Sign in with the temporary password below, then change it right away.', { role: d.roleLabel }),
      body:
        paragraph(et('<b>Sign-in email:</b> {email}', { email: esc(d.email) })) +
        paragraph(et('<b>Temporary password:</b>')) +
        codeBlock(d.tempPassword) +
        button(et('Sign in →'), `${SITE_URL}/auth`) +
        callout(et('For your security, change this password immediately after your first sign-in, from Settings → Security.'), et('Important')) +
        sectionHeading(et("What you'll have access to")) +
        checklist([
          et('Your role: {role}', { role: d.roleLabel }),
          et('The workspace’s shared analyses and reports'),
          et('The tools your team owner has enabled for you'),
        ]),
      footerNote: et("You received this because an owner added you to their workspace on MarketBrain OS."),
    }),
  };
};

const tokenReceipt = (d: { packLabel: string; tokens: number; amount: number; currency?: string; newBalance: number; reference: string; date: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Receipt — {tokens} tokens added to MarketBrain OS', { tokens: d.tokens }),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Receipt — {tokens} tokens added, new balance {balance}.', { tokens: d.tokens, balance: d.newBalance }),
      tag: et('Receipt'),
      heading: et("{tokens} tokens added. You're topped up.", { tokens: d.tokens }),
      heroSubtext: et('Thanks for your purchase — your tokens are available now and never expire.'),
      body:
        sectionHeading(et('Order summary')) +
        metaTable([
          { k: et('Pack'), v: d.packLabel },
          { k: et('Tokens added'), v: `+${d.tokens}` },
          { k: et('Date'), v: d.date },
          { k: et('Reference'), v: d.reference },
          { k: et('Amount paid'), v: money(d.amount, d.currency), total: true },
        ]) +
        balanceCard(et('New token balance'), et('{balance} tokens', { balance: d.newBalance })) +
        sectionHeading(et('What your tokens unlock')) +
        featureRows([
          { icon: '🧭', title: et('Strategy & growth analyses'), desc: et('5 tokens each — pressure-test ideas and find your fastest path to growth.') },
          { icon: '✍️', title: et('Messaging & angles'), desc: et('3 tokens each — generate hooks and score copy for clarity and persuasion.') },
          { icon: '🩺', title: et('Conversion audits'), desc: et('4 tokens each — diagnose funnels and landing pages for friction.') },
        ]) +
        button(et('View billing & invoices →'), `${SITE_URL}/billing`),
      footerLinks: [{ label: 'Billing', href: `${SITE_URL}/billing` }, { label: 'Token store', href: `${SITE_URL}/store` }, { label: 'Support', href: `${SITE_URL}/support` }],
      footerNote: et('Keep this receipt for your records.'),
    }),
  };
};

const subscriptionUpgraded = (d: { planName: string; monthlyTokens: number; price: number; features?: string[]; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et("You're now on {plan}", { plan: d.planName }),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Welcome to {plan} — {tokens} tokens/month and more.', { plan: d.planName, tokens: d.monthlyTokens }),
      tag: et('Subscription'),
      heading: et("You're now on {plan}.", { plan: span(d.planName) }),
      heroSubtext: et('Your plan is active. You now get {tokens} tokens every month, plus everything {plan} unlocks.', { tokens: d.monthlyTokens, plan: d.planName }),
      body:
        metaTable([
          { k: et('Plan'), v: d.planName },
          { k: et('Monthly tokens'), v: String(d.monthlyTokens) },
          { k: et('Price'), v: et('{price}/mo', { price: money(d.price) }), total: true },
        ]) +
        sectionHeading(et("What's included")) +
        checklist(d.features && d.features.length ? d.features : [et('Full access to the intelligence suite'), et('Unlimited analysis history'), et('Advanced reports & exports')]) +
        button(et('Explore your new plan →'), `${SITE_URL}/`),
      footerLinks: [{ label: 'Billing', href: `${SITE_URL}/billing` }, { label: 'Pricing', href: `${SITE_URL}/pricing` }, { label: 'Support', href: `${SITE_URL}/support` }],
    }),
  };
};

const paymentReceipt = (d: { description: string; amount: number; currency?: string; reference: string; date: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Your MarketBrain OS receipt'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Receipt — {amount} for {item}.', { amount: money(d.amount, d.currency), item: d.description }),
      tag: et('Receipt'),
      heading: et('Thanks — here’s your receipt.'),
      heroSubtext: et('A confirmation of your recent payment on MarketBrain OS.'),
      body:
        metaTable([
          { k: et('Item'), v: d.description },
          { k: et('Date'), v: d.date },
          { k: et('Reference'), v: d.reference },
          { k: et('Amount paid'), v: money(d.amount, d.currency), total: true },
        ]) +
        button(et('View billing →'), `${SITE_URL}/billing`),
      footerLinks: [{ label: 'Billing', href: `${SITE_URL}/billing` }, { label: 'Support', href: `${SITE_URL}/support` }],
      footerNote: et('Keep this receipt for your records.'),
    }),
  };
};

// ---- TIER 2 -----------------------------------------------------------------------------------

// Token alerts must not promise a refill the account will never get: the Free allowance is ONE-TIME
// (monthlyTokenRefresh skips free tiers), while paid plans do reset each cycle. Callers should pass
// `replenishes: tier !== 'free'`. sendTemplate's data is typed `any`, so that cannot be enforced by
// the compiler — when the flag is omitted the copy stays deliberately plan-neutral and true either way.
const lowBalance = (d: { balance: number; replenishes?: boolean; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Your token balance is running low'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Only {balance} tokens left.', { balance: d.balance }),
      tag: et('Token alert'),
      heading: et('Your tokens are running low.'),
      heroSubtext: et('You have {balance} tokens left. Top up so your analyses never get interrupted.', { balance: d.balance }),
      body:
        balanceCard(et('Remaining balance'), et('{balance} tokens', { balance: d.balance })) +
        paragraph(et('Purchased token packs never expire and stack on top of your plan allowance.')) +
        (d.replenishes === false
          ? paragraph(et('Your Free allowance is a one-time grant, so it will not refill on its own. Top up or upgrade to keep going.'))
          : d.replenishes === true
            ? paragraph(et('Your plan allowance refreshes at the start of your next billing cycle.'))
            : '') +
        button(et('Buy more tokens →'), `${SITE_URL}/store`),
      footerLinks: [{ label: 'Token store', href: `${SITE_URL}/store` }, { label: 'Pricing', href: `${SITE_URL}/pricing` }],
      footerNote: et('You can turn off token alerts in Settings → Notifications.'),
    }),
  };
};

const outOfTokens = (d: { balance: number; replenishes?: boolean; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et("You're out of tokens"),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Top up to keep running analyses.'),
      tag: et('Token alert'),
      heading: et("You're out of tokens."),
      heroSubtext: d.replenishes === false
        ? et('Your balance has reached zero, so new analyses are paused until you top up or upgrade.')
        : d.replenishes === true
          ? et('Your balance has reached zero, so new analyses are paused until you top up or your plan allowance resets.')
          : et('Your balance has reached zero, so new analyses are paused until you add more tokens.'),
      body:
        paragraph(et('Grab a token pack (they never expire) or upgrade your plan for a larger monthly allowance.')) +
        button(et('Top up now →'), `${SITE_URL}/store`) +
        (d.replenishes === false
          ? callout(et('The Free allowance is one-time and does not refresh. Upgrading to Pro adds tokens every month.'), et('Tip'))
          : d.replenishes === true
            ? callout(et('Monthly tokens refresh automatically at the start of each billing cycle.'), et('Tip'))
            : ''),
      footerLinks: [{ label: 'Token store', href: `${SITE_URL}/store` }, { label: 'Pricing', href: `${SITE_URL}/pricing` }],
      footerNote: et('You can turn off token alerts in Settings → Notifications.'),
    }),
  };
};

const renewalReminder = (d: { planName: string; renewsAt: string; price: number; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Your {plan} plan renews soon', { plan: d.planName }),
    html: renderEmail({
      lang: d.lang,
      preheader: et('{plan} renews on {date}.', { plan: d.planName, date: d.renewsAt }),
      tag: et('Billing'),
      heading: et('Your {plan} plan renews soon.', { plan: span(d.planName) }),
      heroSubtext: et('Your plan renews on {date} for {price}. No action needed — this is just a heads-up.', { date: d.renewsAt, price: money(d.price) }),
      body:
        metaTable([{ k: et('Plan'), v: d.planName }, { k: et('Renews on'), v: d.renewsAt }, { k: et('Amount'), v: et('{price}/mo', { price: money(d.price) }), total: true }]) +
        button(et('Manage subscription →'), `${SITE_URL}/billing`),
      footerLinks: [{ label: 'Billing', href: `${SITE_URL}/billing` }, { label: 'Support', href: `${SITE_URL}/support` }],
    }),
  };
};

const subscriptionRenewed = (d: { planName: string; monthlyTokens: number; amount: number; date: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Your {plan} plan renewed', { plan: d.planName }),
    html: renderEmail({
      lang: d.lang,
      preheader: et('{plan} renewed — {tokens} tokens refreshed.', { plan: d.planName, tokens: d.monthlyTokens }),
      tag: et('Receipt'),
      heading: et('Your {plan} plan renewed.', { plan: span(d.planName) }),
      heroSubtext: et("Your monthly tokens have been refreshed to {tokens}. Here's your receipt.", { tokens: d.monthlyTokens }),
      body:
        metaTable([{ k: et('Plan'), v: d.planName }, { k: et('Date'), v: d.date }, { k: et('Tokens refreshed'), v: String(d.monthlyTokens) }, { k: et('Amount'), v: money(d.amount), total: true }]) +
        button(et('View billing →'), `${SITE_URL}/billing`),
      footerLinks: [{ label: 'Billing', href: `${SITE_URL}/billing` }, { label: 'Support', href: `${SITE_URL}/support` }],
    }),
  };
};

const paymentFailed = (d: { planName: string; amount: number; currency?: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Action needed: your payment failed'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('We couldn’t process your payment.'),
      tag: et('Billing'),
      heading: et('We couldn’t process your payment.'),
      heroSubtext: et("Your {plan} payment of {amount} didn't go through. Update your payment method to avoid losing access.", { plan: d.planName, amount: money(d.amount, d.currency) }),
      body:
        paragraph(et('This can happen if a card expired or a bank declined the charge. Updating your details usually fixes it in seconds.')) +
        button(et('Update payment method →'), `${SITE_URL}/billing`) +
        callout(et("We'll retry automatically, but access to paid features may pause until the payment succeeds."), et('Heads up')),
      footerLinks: [{ label: 'Billing', href: `${SITE_URL}/billing` }, { label: 'Support', href: `${SITE_URL}/support` }],
    }),
  };
};

const subscriptionCancelled = (d: { planName: string; accessUntil?: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Your {plan} plan was cancelled', { plan: d.planName }),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Your subscription has been cancelled.'),
      tag: et('Subscription'),
      heading: et('Your {plan} plan was cancelled.', { plan: span(d.planName) }),
      heroSubtext: d.accessUntil ? et("You'll keep access until {date}, then move to the Free plan.", { date: d.accessUntil }) : et("You've been moved to the Free plan."),
      body:
        paragraph(et('We’re sorry to see you scale back. Your data and analysis history stay safe, and you can upgrade again anytime.')) +
        button(et('Reactivate a plan →'), `${SITE_URL}/pricing`) +
        callout(et("Mind sharing what we could do better? Just reply to this email — we read every response."), et('One favor')),
      footerLinks: [{ label: 'Pricing', href: `${SITE_URL}/pricing` }, { label: 'Support', href: `${SITE_URL}/support` }],
    }),
  };
};

const expansionPurchased = (d: { typeLabel: string; containerName: string; price: number; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Capacity added: {type}', { type: d.typeLabel }),
    html: renderEmail({
      lang: d.lang,
      preheader: et('{type} added to {name}.', { type: d.typeLabel, name: d.containerName }),
      tag: et('Receipt'),
      heading: et('Capacity added.'),
      heroSubtext: et("You added {type} to {name}. It's active immediately.", { type: d.typeLabel, name: d.containerName }),
      body:
        metaTable([{ k: et('Add-on'), v: d.typeLabel }, { k: et('Applied to'), v: d.containerName }, { k: et('Amount'), v: et('{price}/mo', { price: money(d.price) }), total: true }]) +
        button(et('Manage capacity →'), `${SITE_URL}/billing`),
      footerLinks: [{ label: 'Billing', href: `${SITE_URL}/billing` }, { label: 'Support', href: `${SITE_URL}/support` }],
    }),
  };
};

const refundIssued = (d: { amount: number; currency?: string; reference: string; date: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Your refund has been issued'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('A refund of {amount} was issued.', { amount: money(d.amount, d.currency) }),
      tag: et('Refund'),
      heading: et('Your refund has been issued.'),
      heroSubtext: et("We've issued a refund of {amount}. It may take a few business days to appear, depending on your bank.", { amount: money(d.amount, d.currency) }),
      body:
        metaTable([{ k: et('Date'), v: d.date }, { k: et('Reference'), v: d.reference }, { k: et('Amount refunded'), v: money(d.amount, d.currency), total: true }]) +
        button(et('View billing →'), `${SITE_URL}/billing`),
      footerLinks: [{ label: 'Billing', href: `${SITE_URL}/billing` }, { label: 'Support', href: `${SITE_URL}/support` }],
    }),
  };
};

const newSignIn = (d: { device?: string; location?: string; time?: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('New sign-in to your MarketBrain OS account'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('A new sign-in was detected on your account.'),
      tag: et('Security'),
      heading: et('New sign-in detected.'),
      heroSubtext: et('We noticed a sign-in to your account. If this was you, no action is needed.'),
      body:
        metaTable([{ k: et('Device'), v: d.device || et('Unknown') }, { k: et('Location'), v: d.location || et('Unknown') }, { k: et('Time'), v: d.time || et('Just now') }]) +
        callout(et('If this wasn\'t you, reset your password now and review your account. <a href="{url}" style="color:{color};font-weight:700;">Secure my account &rarr;</a>', { url: `${SITE_URL}/settings`, color: RED }), et("Wasn't you?")),
      footerNote: et('You received this security notification to help keep your account safe.'),
    }),
  };
};

const memberBudgetExhausted = (d: { containerName: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Your token budget is used up'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Your budget in {name} is used up for this cycle.', { name: d.containerName }),
      tag: et('Token alert'),
      heading: et('Your token budget is used up.'),
      heroSubtext: et("You've spent your allocated tokens in {name} for this cycle. Ask the owner to allocate more to keep running analyses.", { name: d.containerName }),
      body:
        paragraph(et('Your budget resets at the start of the next billing cycle. In the meantime, an owner or director can increase your allocation.')) +
        button(et('Open your workspace →'), `${SITE_URL}/`),
      footerNote: et('You can turn off token alerts in Settings → Notifications.'),
    }),
  };
};

const ownershipTransferred = (d: { containerName: string; counterpartEmail: string; isNewOwner: boolean; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Ownership of {name} was transferred', { name: d.containerName }),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Ownership of {name} changed.', { name: d.containerName }),
      tag: et('Ownership'),
      heading: d.isNewOwner ? et("You're now the owner of {name}.", { name: span(d.containerName) }) : et('Ownership of {name} was transferred.', { name: span(d.containerName) }),
      heroSubtext: d.isNewOwner
        ? et('{email} transferred ownership to you. You now control members, billing, and settings.', { email: d.counterpartEmail })
        : et('You transferred ownership to {email}. You remain a member with admin access.', { email: d.counterpartEmail }),
      body:
        paragraph(d.isNewOwner ? et('With ownership you can manage members, allocate budgets, buy capacity, and change plan settings.') : et('If this wasn’t intended, contact the new owner or reach our support team.')) +
        button(et('Open workspace →'), `${SITE_URL}/`),
      footerLinks: [{ label: 'Support', href: `${SITE_URL}/support` }],
    }),
  };
};

const briefingReady = (d: { enterpriseName: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Your executive briefing for {name} is ready', { name: d.enterpriseName }),
    html: renderEmail({
      lang: d.lang,
      preheader: et('A new executive briefing is ready for {name}.', { name: d.enterpriseName }),
      tag: et('Intelligence'),
      heading: et('Your executive briefing is ready.'),
      heroSubtext: et('A fresh AI-generated briefing for {name} — wins, risks, opportunities, and recommendations — is waiting for you.', { name: d.enterpriseName }),
      body:
        paragraph(et('Get the strategic picture across your organization at a glance, aggregated over your linked teams and agencies.')) +
        button(et('Read the briefing →'), `${SITE_URL}/enterprise`),
      footerNote: et('You can turn off these alerts in Settings → Notifications.'),
    }),
  };
};

const accountSuspended = (d: { reason?: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Your MarketBrain OS account has been suspended'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Your account access has been suspended.'),
      tag: et('Account'),
      heading: et('Your account has been suspended.'),
      heroSubtext: et('Access to your MarketBrain OS account has been temporarily suspended by an administrator.'),
      body:
        paragraph(d.reason ? et('Reason: {reason}', { reason: esc(d.reason) }) : et('This is usually related to a billing issue or a review of activity on the account.')) +
        paragraph(et('If you believe this is a mistake, please get in touch and we’ll help sort it out.')) +
        button(et('Contact support →'), `${SITE_URL}/support`),
      footerLinks: [{ label: 'Support', href: `${SITE_URL}/support` }],
    }),
  };
};

const accountReinstated = (d: { lang?: string } = {}): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Your MarketBrain OS account has been reinstated'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Your account access has been restored.'),
      tag: et('Account'),
      heading: et("You're back in."),
      heroSubtext: et('Your account has been reinstated and full access is restored.'),
      body:
        paragraph(et('Everything is right where you left it — your analyses, reports, and settings are intact.')) +
        button(et('Return to your dashboard →'), `${SITE_URL}/`),
      footerLinks: FOOTER_LINKS,
    }),
  };
};

// Sent by deleteAccount to the address on the token, just before the Auth user is removed (after that
// there is no address left to send to). No sign-in CTA: the account no longer exists.
const accountDeleted = (d: { firstName?: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Your MarketBrain OS account has been deleted'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Your account and its data have been deleted, as you requested.'),
      tag: et('Account'),
      heading: d.firstName ? et('Your account has been deleted, {name}.', { name: esc(d.firstName) }) : et('Your account has been deleted.'),
      heroSubtext: et('As you requested, your MarketBrain OS account has been closed and the data it held has been removed.'),
      body:
        sectionHeading(et('What was deleted')) +
        checklist([
          et('Your profile and sign-in — you can no longer sign in with this account.'),
          et('Every analysis and report you created, including ones shared with a team, client or enterprise library.'),
          et('Your history, notifications, workspace seats and open invitations.'),
          et('Unused tokens, which are forfeited and not refunded.'),
        ]) +
        sectionHeading(et('What was kept, and why')) +
        paragraph(et('Payment records and security logs are retained for as long as the law and our accountants require (Privacy Policy §6). Your name and email address have been removed from them; only an internal reference remains.')) +
        callout(et('If you did not do this, contact <a href="mailto:support@marketbrainos.app" style="color:{color};font-weight:700;">support@marketbrainos.app</a> immediately.', { color: RED }), et('Didn’t request this?')) +
        paragraph('<span style="font-size:13px;color:#8a8a8a;">' + et('You are welcome back any time — signing up again creates a brand-new account; nothing from this one is restored.') + '</span>'),
      footerLinks: [{ label: 'Privacy Policy', href: `${SITE_URL}/privacy` }, { label: 'Support', href: 'mailto:support@marketbrainos.app' }],
      footerNote: et('This is the last email you will receive from MarketBrain OS about this account.'),
    }),
  };
};

// ---- Dispatch table ---------------------------------------------------------------------------


/**
 * ONB-D3 — "Why not just ask ChatGPT?" (GTM part 12).
 *
 * THE OBJECTION EVERY BUYER HAS, ANSWERED HONESTLY. The product runs on the same class of
 * model somebody can use for free in a chat window, and pretending otherwise fails the
 * moment they try it. So the email concedes the point in its first line and argues the
 * real difference — structure, a live page fetch, history, and the same format for
 * everybody on a team — which are things a chat window genuinely does not do.
 *
 * The playbook's draft of this email listed "multi-variant prediction" as a
 * differentiator. It is not one, because the product does not predict; the line here
 * claims the comparison it actually performs.
 */
const onboardingWhyNotChatgpt = (d: { firstName?: string; unsubUrl?: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Honest answer to "why not just use ChatGPT?"'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Same model family. Different output: scored, sectioned, saved, comparable.'),
      tag: et('Getting started'),
      heading: et('Why not just ask ChatGPT?'),
      heroSubtext: et("Fair question, and worth answering straight rather than dodging."),
      body:
        paragraph(d.firstName
          ? et('Hi {name} — MarketBrain OS runs on the same class of model you can use directly. We are not smarter than it.', { name: esc(d.firstName) })
          : et('Hi — MarketBrain OS runs on the same class of model you can use directly. We are not smarter than it.')) +
        paragraph(et('What differs is everything around the model:')) +
        featureRows([
          { icon: '📐', title: et('Structure'), desc: et('Every run returns the same sections — score, findings, why it matters, do this. Tuesday and Thursday are comparable.') },
          { icon: '🔗', title: et('Live page audits'), desc: et('Conversion Doctor fetches the actual URL and reads what is there. No pasting, no guessing.') },
          { icon: '🗂️', title: et('Memory'), desc: et('History keeps every result and Reports group them. Nothing is lost in a scrolling chat.') },
          { icon: '👥', title: et('One format for a team'), desc: et('Everybody asking the same question gets the same shape of answer.') },
        ]) +
        button(et('Compare two headlines →'), `${SITE_URL}/test-lab`, et('One run, 5 tokens')) +
        paragraph(et('If two headlines are being argued about right now, that is the fastest way to feel the difference.')),
      ...lifecycleFooter(d, et),
    }),
  };
};

/**
 * ONB-D7 — one week in (GTM part 12).
 *
 * CARRIES THEIR ACTUAL NUMBERS. A week-one email that says "here is what you could do"
 * to somebody who has run nothing is noise; one that names their balance and what they
 * have saved is about them. The dispatcher supplies both, and the copy branches on
 * whether anything was actually run.
 */
const onboardingWeekOne = (d: {
  firstName?: string; balance?: number; analysisCount?: number; unsubUrl?: string; lang?: string;
}): RenderedEmail => {
  const et = emailT(d.lang);
  const ran = (d.analysisCount ?? 0) > 0;
  const balance = d.balance ?? 0;
  return {
    subject: ran
      ? et('{balance} tokens left — the chain that uses them best', { balance })
      : et('One week in — the 60-second version'),
    html: renderEmail({
      lang: d.lang,
      preheader: ran
        ? et('Chain a saved result into the next tool, and save what you want to keep.')
        : et('Pick one page you already have. That is the whole first run.'),
      tag: et('Getting started'),
      heading: ran ? et('A week in') : et('Still worth two minutes'),
      heroSubtext: ran
        ? (d.analysisCount === 1
          ? et('You have {balance} tokens and {count} saved result.', { balance, count: d.analysisCount })
          : et('You have {balance} tokens and {count} saved results.', { balance, count: d.analysisCount as number }))
        : et('Nothing run yet — which usually means the first step looked bigger than it is.'),
      body: ran
        ? paragraph(et('Two things most people find in week two:')) +
          sectionHeading(et('Chaining')) +
          paragraph(et('Feed a saved Audience Intelligence result into Messaging Analyzer and the copy scoring is grounded in the personas you already generated — rather than in a generic reader.')) +
          sectionHeading(et('Reports')) +
          paragraph(et('Open any result in History and save it as a report to group related runs. On paid plans a report exports as a PDF for a client or a manager.')) +
          button(et('Open your history →'), `${SITE_URL}/history`)
        : paragraph(d.firstName
          ? et('Hi {name} — the quickest first run is a page you already have: paste the URL into Conversion Doctor, say who it is for and what you want them to do, and read the three things it finds.', { name: esc(d.firstName) })
          : et('Hi — the quickest first run is a page you already have: paste the URL into Conversion Doctor, say who it is for and what you want them to do, and read the three things it finds.')) +
          paragraph(et('It costs 4 tokens and takes about a minute.')) +
          button(et('Audit a page →'), `${SITE_URL}/conversion-doctor`, et('Roughly 60 seconds')),
      ...lifecycleFooter(d, et),
    }),
  };
};


/* ==============================================================================================
   LIFECYCLE — the onboarding sequence and the activation nudges (GTM part 12 §2.1–2.2)

   These are MARKETING mail: nobody asked for any individual one of them. Every template here
   takes `unsubUrl` and puts it in the footer, `MARKETING_KEYS` lists them, and `sendTemplate`
   refuses to send one without a working link. The transactional templates above deliberately
   do not carry it — an unsubscribe control on a receipt teaches people that unsubscribing
   stops their receipts.
   ============================================================================================== */


/**
 * ONB-D1 — how to read a report.
 *
 * Branches on whether they have run anything, because the same email is either "here is what
 * your result means" or "here is what will come back" — and sending the first to somebody
 * with no results is how a sequence tells its reader it is not paying attention.
 */
const onboardingHowToRead = (d: {
  firstName?: string; analysisCount?: number; unsubUrl?: string; lang?: string;
}): RenderedEmail => {
  const et = emailT(d.lang);
  const ran = (d.analysisCount ?? 0) > 0;
  return {
    subject: ran ? et('Your result, explained') : et('The three parts of every MarketBrain OS report'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Why "why it matters" and "do this" are the parts to act on, not the score.'),
      tag: et('Getting started'),
      heading: ran ? et('How to read what came back') : et('What a report looks like'),
      heroSubtext: ran
        ? et('You have a result. The score is the least useful part of it.')
        : et('Before your first run, here is what comes back — so you know what to look for.'),
      body:
        paragraph(d.firstName
          ? et('Hi {name} — every report has three layers, and they are worth different amounts.', { name: esc(d.firstName) })
          : et('Hi — every report has three layers, and they are worth different amounts.')) +
        steps([
          et('<b>The score or verdict</b> — a 0–100 number. Useful for comparing two versions of the same thing. Not useful on its own, and not a forecast.'),
          et('<b>The findings, each with why it matters</b> — the reasoning. This is where you decide whether you agree.'),
          et('<b>"Do this" per finding</b> — the concrete change. Copy it into your task list.'),
        ]) +
        callout(et('Run it, change one thing, run it again. Same input, same structure, comparable score — that repeatability is the thing an open chat window cannot give you.'), et('The habit that makes it pay')) +
        button(ran ? et('Open your results →') : et('Run your first analysis →'), `${SITE_URL}${ran ? '/history' : '/conversion-doctor'}`),
      ...lifecycleFooter(d, et),
    }),
  };
};

/**
 * ONB-D14 — a question from the founder.
 *
 * DELIBERATELY PLAIN. No hero art, no button, no tracked CTA: the ask is a reply, and an
 * email that looks like a campaign does not get one. The spec calls this Mode A with the
 * founder on reply-to; the layout's reply-to is already a monitored address.
 */
const onboardingFounderQuestion = (d: {
  firstName?: string; analysisCount?: number; unsubUrl?: string; lang?: string;
}): RenderedEmail => {
  const et = emailT(d.lang);
  const n = d.analysisCount ?? 0;
  const name = d.firstName ? esc(d.firstName) : '';
  const signedUp = d.firstName
    ? (n > 0
      ? (n === 1
        ? et('Hi {name} — two weeks ago you signed up and ran {n} analysis.', { name, n })
        : et('Hi {name} — two weeks ago you signed up and ran {n} analyses.', { name, n }))
      : et('Hi {name} — two weeks ago you signed up.', { name }))
    : (n > 0
      ? (n === 1
        ? et('Hi — two weeks ago you signed up and ran {n} analysis.', { n })
        : et('Hi — two weeks ago you signed up and ran {n} analyses.', { n }))
      : et('Hi — two weeks ago you signed up.'));
  return {
    subject: et('What were you trying to decide?'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('One question, no survey. A sentence is plenty.'),
      tag: et('From the founder'),
      heading: et('One question'),
      heroSubtext: et('I read every reply to this one.'),
      body:
        paragraph(signedUp) +
        paragraph(et('What decision were you trying to make? A launch, a page rewrite, a pitch, a client deliverable — whatever it was.')) +
        paragraph(et('I ask because the tools are only as good as the decisions they are pointed at, and your answer tells me what to build next. Just hit reply.')) +
        paragraph(et('— Founder, MarketBrain OS')),
      ...lifecycleFooter(d, et),
    }),
  };
};

/**
 * ONB-D30 — where you are, and what is next.
 *
 * THEIR NUMBERS, NOT OUR PITCH. Three lines of account summary and one next step chosen by
 * what those lines say: somebody who has run nothing needs a different sentence from somebody
 * who has run eleven times, and a single generic "upgrade?" serves neither.
 */
const onboardingMonthOne = (d: {
  firstName?: string; balance?: number; analysisCount?: number; tier?: string; unsubUrl?: string; lang?: string;
}): RenderedEmail => {
  const et = emailT(d.lang);
  const n = d.analysisCount ?? 0;
  const balance = d.balance ?? 0;
  const paid = String(d.tier || 'free') !== 'free';
  const next = n === 0
    ? paragraph(et('You have not run anything yet, which usually means the first step felt like work. It does not have to be: paste one URL into Conversion Doctor and the tool does the rest.'))
      + button(et('Audit a page →'), `${SITE_URL}/conversion-doctor`, et('4 tokens · about a minute'))
    : paid
      ? paragraph(et('If somebody else is reading your exports — a client, a manager, a colleague — Team gives them their own login and a shared library of everything you have run.'))
        + button(et('See what Team adds →'), `${SITE_URL}/pricing`)
      : paragraph(balance === 1
        ? et('You have {balance} token left. They do not refill, but they do not expire either. The highest-value run is usually the one you are avoiding: the page or offer you already suspect is weak.', { balance })
        : et('You have {balance} tokens left. They do not refill, but they do not expire either. The highest-value run is usually the one you are avoiding: the page or offer you already suspect is weak.', { balance }))
        + button(et('Pick a tool →'), `${SITE_URL}/`);
  return {
    subject: et('One month in — your numbers'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('A short account summary, and the one next step that fits it.'),
      tag: et('Month one'),
      heading: et('Thirty days in'),
      heroSubtext: et('Your account in two lines, and what to do with it.'),
      body:
        paragraph(d.firstName
          ? et('Hi {name} — here is where you are:', { name: esc(d.firstName) })
          : et('Hi — here is where you are:')) +
        metaTable([
          { k: et('Analyses run'), v: String(n) },
          { k: et('Tokens remaining'), v: String(balance) },
        ]) +
        next,
      ...lifecycleFooter(d, et),
    }),
  };
};

/**
 * ACT-1 — signed up, ran nothing (48h).
 *
 * The spec's diagnosis is the whole email: people do not start because the first step LOOKS
 * like it needs a brief. So the body is three inputs that need no preparation at all, with
 * their costs, rather than encouragement.
 */
const activationNoRun = (d: { firstName?: string; balance?: number; unsubUrl?: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  const balance = d.balance ?? 20;
  return {
    subject: et('Your {balance} tokens are still untouched', { balance }),
    html: renderEmail({
      lang: d.lang,
      preheader: et('No brief to write. Paste a URL, get a scored audit.'),
      tag: et('Getting started'),
      heading: et('One URL is all you need'),
      heroSubtext: et('The first step looks like it needs preparation. It does not.'),
      body:
        paragraph(d.firstName
          ? et('Hi {name} — three inputs that work with zero preparation:', { name: esc(d.firstName) })
          : et('Hi — three inputs that work with zero preparation:')) +
        steps([
          et('<b>Your homepage URL</b> → Conversion Doctor (4 tokens). The page is fetched and read for you.'),
          et("<b>A competitor's page URL</b> → Conversion Doctor again. Compare the two scores."),
          et("<b>Two headlines you cannot choose between</b> → TestLab Pro (5 tokens). Paste both."),
        ]) +
        paragraph(et('Any one of them takes about a minute and leaves you with most of your {balance} tokens.', { balance })) +
        button(et('Paste a URL →'), `${SITE_URL}/conversion-doctor`),
      ...lifecycleFooter(d, et),
    }),
  };
};

/**
 * ACT-2 — one run, no second (72h after the first).
 *
 * THE SECOND RUN IS ACTIVATION (part 03 §6.2), so this is the single highest-leverage email
 * in the sequence. It names the tool they used and the one that pairs with it, because "come
 * back and run something" is advice nobody acts on.
 */
// Marked with emsg(): these are looked up by key at send time, so et() translates them where they render.
const PAIRINGS: Record<string, string> = {
  ConversionDoctor_Audit: emsg('Apply one of the rewrites it gave you, then put the old headline against the new one in <b>TestLab Pro</b> (5 tokens).'),
  TestLab_Simulation: emsg('Put the winning variant on the page and run <b>Conversion Doctor</b> on the live URL (4 tokens).'),
  AngleMiner_Generate: emsg('Take your top two angles into <b>TestLab Pro</b> and let it rank them (5 tokens).'),
  StrategyLab_Analyze: emsg('<b>Growth Analyzer</b> answers the follow-up: where this grows fastest (5 tokens).'),
  AudienceIntel_Analyze: emsg('Feed the personas into <b>Messaging Analyzer</b> and score your copy against them (3 tokens).'),
  OfferAnalyzer_Analyze: emsg('Run <b>Conversion Doctor</b> on the page that sells the offer — the two findings usually disagree, and that gap is the work.'),
};

const activationSecondRun = (d: {
  firstName?: string; lastTool?: string; lastToolLabel?: string; lastScore?: number | null; unsubUrl?: string; lang?: string;
}): RenderedEmail => {
  const et = emailT(d.lang);
  const pairing = PAIRINGS[String(d.lastTool)] ? et(PAIRINGS[String(d.lastTool)]) : et('Run the same tool on a competitor and compare the two scores.');
  const label = d.lastToolLabel || et('your first analysis');
  return {
    subject: et('One result is a data point. Two is a direction.'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Same input, one change, comparable score. That is the whole method.'),
      tag: et('Next step'),
      heading: et('The natural next step'),
      heroSubtext: typeof d.lastScore === 'number'
        ? et('You ran {label} and scored {score}/100.', { label: esc(label), score: d.lastScore })
        : et('You ran {label}.', { label: esc(label) }),
      body:
        paragraph(d.firstName
          ? et('Hi {name} — one result tells you where you stand. The second tells you whether a change helped, which is the only question that matters.', { name: esc(d.firstName) })
          : et('Hi — one result tells you where you stand. The second tells you whether a change helped, which is the only question that matters.')) +
        callout(pairing, et('From where you are')) +
        button(et('Open your last result →'), `${SITE_URL}/history`),
      ...lifecycleFooter(d, et),
    }),
  };
};


/**
 * ACT-3P — paying for export, never exported.
 *
 * The free-tier twin (ACT-3F) is a pitch to upgrade and is deliberately NOT here: it asks
 * somebody to buy something that cannot be bought yet. It belongs with the rest of the
 * billing-gated mail.
 */
const activationNeverExported = (d: {
  firstName?: string; analysisCount?: number; planName?: string; unsubUrl?: string; lang?: string;
}): RenderedEmail => {
  const et = emailT(d.lang);
  const plan = d.planName ? esc(d.planName) : et('your plan');
  return {
    subject: et('Your results can leave the app'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Turn a saved result into something you can hand to a client or a manager.'),
      tag: et('Your plan'),
      heading: et('The export button you have not pressed'),
      heroSubtext: et('{count} analyses run, none exported yet.', { count: d.analysisCount ?? 0 }),
      body:
        paragraph(d.firstName
          ? et('Hi {name} — export is the part of {plan} that turns a result into a deliverable. Three formats, all from the same result:', { name: esc(d.firstName), plan })
          : et('Hi — export is the part of {plan} that turns a result into a deliverable. Three formats, all from the same result:', { plan })) +
        featureRows([
          { icon: '📄', title: et('PDF'), desc: et('The full report — score, findings, actions — plain enough to forward to a client.') },
          { icon: '📊', title: et('CSV'), desc: et('Findings as rows, for a sheet or a task tracker.') },
          { icon: '📝', title: et('TXT'), desc: et('Clean text for pasting into a doc or a deck.') },
        ]) +
        paragraph(et('Open any result in History, or group several with <strong>Save as report</strong> first and export the set together.')) +
        button(et('Export a result →'), `${SITE_URL}/history`),
      ...lifecycleFooter(d, et),
    }),
  };
};

/**
 * INV-1 — the first day inside somebody else's workspace.
 *
 * A member did not choose this product; their employer did. The three things below are the
 * three that cause support questions, in the order they cause them — whose tokens am I
 * spending, where does my work end up, and what am I allowed to do.
 */
const memberFirstSteps = (d: {
  firstName?: string; containerName?: string; containerType?: string; roleLabel?: string; unsubUrl?: string; lang?: string;
}): RenderedEmail => {
  const et = emailT(d.lang);
  const where = d.containerType === 'agency' ? '/agency' : d.containerType === 'enterprise' ? '/enterprise' : '/team';
  const name = d.containerName || et('your workspace');
  return {
    subject: et("You're in {name} — three things to know", { name }),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Where results go, whose tokens you are using, and what your role can do.'),
      tag: et('Getting started'),
      heading: et('Your first day in {name}', { name: esc(name) }),
      heroSubtext: d.roleLabel ? et('You are a {role} here.', { role: esc(d.roleLabel) }) : et('Three things that save confusion later.'),
      body:
        paragraph(d.firstName
          ? et('Hi {name} — three things that save confusion later:', { name: esc(d.firstName) })
          : et('Hi — three things that save confusion later:')) +
        steps([
          et('<b>Whose tokens.</b> Analyses you run inside {name} draw on its shared balance, not a personal plan. You never need to buy anything.', { name: esc(name) }),
          et('<b>Where results go.</b> Anything you run with the scope switcher set to {name} is visible to the rest of the team. Set it to <b>Personal</b> for scratch work.', { name: esc(name) }),
          et('<b>What your role can do.</b> Roles decide who can invite people, change budgets and remove members. If something is greyed out, that is why.'),
        ]) +
        button(et('Open {name} →', { name }), `${SITE_URL}${where}`),
      ...lifecycleFooter(d, et),
    }),
  };
};

/** INV-2 — three days in, nothing run. The easiest start is to copy a colleague. */
const memberFirstRun = (d: {
  firstName?: string; containerName?: string; containerType?: string; unsubUrl?: string; lang?: string;
}): RenderedEmail => {
  const et = emailT(d.lang);
  const where = d.containerType === 'agency' ? '/agency' : d.containerType === 'enterprise' ? '/enterprise' : '/team';
  const name = d.containerName || et('your workspace');
  return {
    subject: et('Your first run in {name}', { name }),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Follow a teammate: same tool, your own input, directly comparable.'),
      tag: et('Getting started'),
      heading: et('The easiest start is somebody else’s'),
      heroSubtext: et('Three days in {name} and nothing run yet.', { name: esc(name) }),
      body:
        paragraph(d.firstName
          ? et('Hi {name} — open the shared library, find the most recent result somebody ran, and run the same tool on your own page, offer or copy.', { name: esc(d.firstName) })
          : et('Hi — open the shared library, find the most recent result somebody ran, and run the same tool on your own page, offer or copy.')) +
        paragraph(et('Same structure means the two are directly comparable, which is most of the point of doing this in a team rather than in separate chat windows.')) +
        paragraph(et('It costs a few tokens from the shared pool. Nobody is watching the meter that closely.')) +
        button(et('Open the shared library →'), `${SITE_URL}${where}`),
      ...lifecycleFooter(d, et),
    }),
  };
};

/**
 * WB-30 — a month quiet.
 *
 * NO CHANGELOG BULLETS. The spec fills this with "what shipped while you were away", from a
 * list somebody maintains by hand in admin settings. A list nobody updates becomes an email
 * that says "Since then:" followed by nothing, which is worse than not mentioning it.
 */
const winBack30 = (d: {
  firstName?: string; balance?: number; analysisCount?: number; paid?: boolean; planName?: string; unsubUrl?: string; lang?: string;
}): RenderedEmail => {
  const et = emailT(d.lang);
  const balance = d.balance ?? 0;
  const count = d.analysisCount ?? 0;
  const plan = d.planName ? esc(d.planName) : et('Your plan');
  return {
    subject: d.paid
      ? et('You have {balance} tokens you have not touched', { balance })
      : et('Your results are still here'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('The fastest way back in is the thing you changed most recently.'),
      tag: et('A month on'),
      heading: et('It has been a month'),
      heroSubtext: d.paid
        ? et('{plan} has been adding tokens the whole time — {balance} are waiting.', { plan, balance })
        : (count === 1
          ? et('Your {balance} tokens and {count} saved result are where you left them.', { balance, count })
          : et('Your {balance} tokens and {count} saved results are where you left them.', { balance, count })),
      body:
        paragraph(d.firstName
          ? et('Hi {name} — no pitch. If you are back, the fastest re-entry is whatever you have changed most recently: a page, an offer, a pitch. Paste it in and see where it scores.', { name: esc(d.firstName) })
          : et('Hi — no pitch. If you are back, the fastest re-entry is whatever you have changed most recently: a page, an offer, a pitch. Paste it in and see where it scores.')) +
        button(et('Open your history →'), `${SITE_URL}/history`),
      ...lifecycleFooter(d, et),
    }),
  };
};

/** WB-60 — one concrete thing to run, not a "we miss you". */
const winBack60 = (d: { firstName?: string; balance?: number; unsubUrl?: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  const balance = d.balance ?? 0;
  return {
    subject: et('One page. Four tokens. Two minutes.'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Not a "we miss you" — one specific audit to run on something you already have.'),
      tag: et('A suggestion'),
      heading: et('One specific thing'),
      heroSubtext: et('No "we miss you". A suggestion instead.'),
      body:
        paragraph(d.firstName
          ? et('Hi {name} — take the page you are most uneasy about. The one where traffic arrives and nothing happens.', { name: esc(d.firstName) })
          : et('Hi — take the page you are most uneasy about. The one where traffic arrives and nothing happens.')) +
        paragraph(balance > 0
          ? et('Run Conversion Doctor on the live URL. It costs 4 tokens and you have {balance}, and you get the blockers ranked with a rewrite for each.', { balance })
          : et('Run Conversion Doctor on the live URL. It costs 4 tokens, and you get the blockers ranked with a rewrite for each.')) +
        (balance > 0
          ? button(et('Audit that page →'), `${SITE_URL}/conversion-doctor`)
          /* At zero there is nothing honest to offer yet: buying is not live. Say so rather
             than sending somebody to a button that cannot complete. */
          : paragraph(et('Your balance is at zero, so this one is on hold until top-ups open. Nothing you saved has gone anywhere in the meantime.'))) +
        paragraph(et('If the result is not worth two minutes, reply and say so. I would rather hear that than nothing.')),
      ...lifecycleFooter(d, et),
    }),
  };
};

/**
 * WB-90 — the last one.
 *
 * It says it is the last one, so it has to BE the last one: the dispatcher records a
 * dormant pause after this send and nothing further goes out until they sign in again. An
 * email that promises silence and then keeps mailing is the one that earns a complaint.
 */
const winBack90 = (d: { firstName?: string; unsubUrl?: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Should I stop emailing?'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('After this we go quiet. Your account and results stay.'),
      tag: et('Last one'),
      heading: et('Closing the loop'),
      heroSubtext: et('Three months without a run, so this is the last one.'),
      body:
        paragraph(d.firstName
          ? et('Hi {name} — I will assume this was not the right fit, and this is the last of these you will get.', { name: esc(d.firstName) })
          : et('Hi — I will assume this was not the right fit, and this is the last of these you will get.')) +
        paragraph(et('Your account and every saved result stay exactly where they are. Sign in whenever and things pick up again.')) +
        paragraph(et('If you have thirty seconds: was it the tools, the price, the timing, or something else? Two words help more than you would think — just reply.')) +
        paragraph(et('— Founder, MarketBrain OS')),
      ...lifecycleFooter(d, et),
    }),
  };
};

/**
 * NPS-1 — one number.
 *
 * ELEVEN LINKS, NOT A FORM. The score is captured by the click itself, because a survey
 * that needs a page to load before it records anything measures who has patience, not who
 * would recommend. Each link carries the same signed token the unsubscribe link uses.
 */
const npsAsk = (d: { firstName?: string; npsUrls?: string[]; unsubUrl?: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  const urls = Array.isArray(d.npsUrls) ? d.npsUrls : [];
  const scale = urls.length === 11
    ? `<p style="font-size:18px;line-height:2;margin:0 0 8px;">${urls
        .map((u, n) => `<a href="${esc(u)}" style="color:${RED};font-weight:700;text-decoration:none;padding:0 6px;">${n}</a>`)
        .join('·')}</p><p style="font-size:12px;color:#9a9a9a;margin:0;">${et('Click a number — that is the whole survey.')}</p>`
    : '';
  return {
    subject: et('One number, 0 to 10'),
    html: renderEmail({
      lang: d.lang,
      preheader: et('One click. A comment is optional and read by the founder.'),
      tag: et('One question'),
      heading: et('How likely are you to recommend us?'),
      heroSubtext: et('To somebody who makes marketing decisions.'),
      body:
        paragraph(d.firstName
          ? et('Hi {name} — one number, nothing else:', { name: esc(d.firstName) })
          : et('Hi — one number, nothing else:')) +
        scale +
        paragraph(et('If you want to say why, there is a box on the next page. I read every one.')) +
        paragraph(et('— Founder, MarketBrain OS')),
      ...lifecycleFooter(d, et),
    }),
  };
};

const passReminder = (d: { planName: string; expiresAt: string; daysLeft: number; amount: number; currency: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: d.daysLeft === 1
      ? et('Your {plan} pass ends in {days} day', { plan: d.planName, days: d.daysLeft })
      : et('Your {plan} pass ends in {days} days', { plan: d.planName, days: d.daysLeft }),
    html: renderEmail({
      lang: d.lang,
      preheader: et('{plan} ends on {date}. Renew for {amount} to keep going.', { plan: d.planName, date: d.expiresAt, amount: money(d.amount, d.currency) }),
      tag: et('Billing'),
      heading: et('Your {plan} pass ends soon.', { plan: span(d.planName) }),
      heroSubtext: et('It ends on {date}. Your pass does not renew by itself — renewing now adds 30 days to the end, so you lose nothing by doing it early.', { date: d.expiresAt }),
      body: metaTable([
        { k: et('Plan'), v: d.planName },
        { k: et('Ends'), v: d.expiresAt },
        { k: et('Renewal'), v: money(d.amount, d.currency), total: true },
      ]) + button(et('Renew my pass →'), `${SITE_URL}/billing`),
      footerLinks: [{ label: 'Billing', href: `${SITE_URL}/billing` }, { label: 'Support', href: `${SITE_URL}/support` }],
      footerNote: et('You received this because your plan is about to end.'),
    }),
  };
};

const passExpired = (d: { planName: string; lang?: string }): RenderedEmail => {
  const et = emailT(d.lang);
  return {
    subject: et('Your {plan} pass has ended', { plan: d.planName }),
    html: renderEmail({
      lang: d.lang,
      preheader: et('Your account is on Free now. Purchased tokens are kept.'),
      tag: et('Billing'),
      heading: et('Your {plan} pass has ended.', { plan: span(d.planName) }),
      heroSubtext: et('Your account is on the Free plan now. Tokens you bought are still yours, and buying a new pass restores everything straight away.'),
      body: button(et('Buy a new pass →'), `${SITE_URL}/billing`),
      footerLinks: [{ label: 'Billing', href: `${SITE_URL}/billing` }, { label: 'Support', href: `${SITE_URL}/support` }],
      footerNote: et('You received this because your plan ended.'),
    }),
  };
};

/* To the founder, not a customer: a payment that was taken but not granted, or webhooks missed.
   Deliberately English-only and not wrapped in et(): it is an internal alert whose lines are
   dynamic English diagnostics, not copy a customer reads. */
const billingAlert = (d: { title: string; lines: string[] }): RenderedEmail => ({
  subject: `[Billing] ${d.title}`,
  html: renderEmail({
    preheader: d.title,
    tag: 'Billing alert',
    heading: esc(d.title), // heading is raw HTML in the layout; the title may carry an email or plan name
    heroSubtext: 'Review the items below — each line says what happened. Check billing_reviews in Firestore and the Bachs dashboard before granting anything by hand.',
    body: metaTable((d.lines || []).map((line, i) => ({ k: String(i + 1), v: line }))),
    footerLinks: [],
    footerNote: 'Sent by the MarketBrain OS billing checks.',
  }),
});

export const EMAIL_TEMPLATES = {
  welcome, verifyEmail, passwordReset, passwordChanged, memberInvite, memberAdded,
  tokenReceipt, subscriptionUpgraded, paymentReceipt,
  passReminder, passExpired, billingAlert,
  lowBalance, outOfTokens, renewalReminder, subscriptionRenewed, paymentFailed,
  subscriptionCancelled, expansionPurchased, refundIssued, newSignIn,
  memberBudgetExhausted, ownershipTransferred, briefingReady, accountSuspended, accountReinstated,
  accountDeleted,
  onboardingWhyNotChatgpt, onboardingWeekOne,
  onboardingHowToRead, onboardingFounderQuestion, onboardingMonthOne,
  activationNoRun, activationSecondRun, activationNeverExported,
  memberFirstSteps, memberFirstRun,
  winBack30, winBack60, winBack90, npsAsk,
} as const;

export type EmailTemplateKey = keyof typeof EMAIL_TEMPLATES;

/**
 * WHICH KEYS ARE MARKETING MAIL. `sendTemplate` refuses to send any of these without a
 * working unsubscribe link, so this set is the one place that decides which mail is
 * subject to that rule — and anything not listed here is transactional by default, which
 * is the right default: an unsubscribe control on a receipt is worse than none.
 */
export const MARKETING_KEYS: ReadonlySet<EmailTemplateKey> = new Set<EmailTemplateKey>([
  'onboardingWhyNotChatgpt', 'onboardingWeekOne',
  'onboardingHowToRead', 'onboardingFounderQuestion', 'onboardingMonthOne',
  'activationNoRun', 'activationSecondRun', 'activationNeverExported',
  'memberFirstSteps', 'memberFirstRun',
  'winBack30', 'winBack60', 'winBack90', 'npsAsk',
]);
