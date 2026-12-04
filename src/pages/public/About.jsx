const ICONS = {
  pencil:
    'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
  user: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
  users:
    'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z',
  shieldCheck:
    'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
  code: 'M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4',
  x: 'M6 18L18 6M6 6l12 12',
  checkCircle: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  check: 'M5 13l4 4L19 7',
  layers:
    'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10',
  link: 'M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1',
  eye: 'M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z',
  refresh:
    'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15',
  chat: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z',
  scale:
    'M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3',
  card: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
  warning:
    'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
  info: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  minus: 'M15 12H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z',
}

function Icon({ name, className = 'w-5 h-5' }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        d={ICONS[name]}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  )
}

const CARD = 'bg-white border border-slate-200/80 rounded-2xl shadow-sm'

const BEFORE = [
  {
    title: 'Too Many Websites',
    text: 'Important IPO information is spread across multiple websites and platforms.',
  },
  {
    title: 'Different Information Sources',
    text: 'Financials, subscription data, IPO dates, news, and other details often require separate searches.',
  },
  {
    title: 'Time-Consuming Research',
    text: 'Finding and comparing all the relevant information can take considerable time.',
  },
  {
    title: 'Hard to Keep Track',
    text: 'Important IPO updates can be easy to miss when information is scattered.',
  },
]

const AFTER = [
  {
    title: 'Information in One Place',
    text: 'Bring important IPO information together in a simple, organized format.',
  },
  {
    title: 'Easy IPO Research',
    text: 'Find key IPO details, dates, financial information, subscription data, news, and more.',
  },
  {
    title: 'Quick Comparison',
    text: 'Understand important IPO information without jumping between multiple websites.',
  },
  {
    title: 'Interactive Event Calendar',
    text: 'Seamless timeline showing bidding dates, allotment announcements, UPI mandate deadlines, and listing bells.',
  },
]

const PRINCIPLES = [
  {
    n: '01',
    icon: 'eye',
    title: 'Simple & Clear',
    text: 'IPO information should be easy to find and understand without unnecessary complexity.',
    tag: 'Simple Information',
  },
  {
    n: '02',
    icon: 'shieldCheck',
    title: 'Independent & Transparent',
    text: 'IPO Tracer is built independently with the goal of presenting information clearly and objectively.',
    tag: 'Independent Platform',
  },
  {
    n: '03',
    icon: 'refresh',
    title: 'Always Improving',
    text: "I'm continuously learning, researching, and improving the platform to make IPO research more useful.",
    tag: 'Built Through Learning',
  },
]

const NOT_LIST = [
  {
    icon: 'scale',
    badge: 'Informational Only',
    title: 'Not Investment Advice',
    text: 'IPO Tracer provides information and research tools, not personalized investment recommendations.',
    foot: 'No Advisory Service',
  },
  {
    icon: 'card',
    badge: 'Zero Execution',
    title: 'Not a Brokerage',
    text: 'IPO Tracer does not execute trades or manage investments.',
    foot: 'Non-Transacting Platform',
  },
  {
    icon: 'warning',
    badge: 'Market Risk',
    title: 'Not a Guarantee',
    text: 'Information, predictions, GMP data, and market expectations can change and should not be treated as guaranteed outcomes.',
    foot: 'Subject to Volatility',
  },
]

function SectionHeading({ title, subtitle }) {
  return (
    <div className="text-center max-w-xl mx-auto space-y-2">
      <h2 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">
        {title}
      </h2>
      {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
    </div>
  )
}

export default function About() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12 animate-fade-in">
      {/* Hero */}
      <section className="max-w-4xl mx-auto text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-100">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[11px] text-emerald-700 font-semibold tracking-wide">
            Built by an Investor, for Investors • Founder&apos;s Note
          </span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
          Why I Built <span className="text-emerald-600">IPO Tracer</span>
        </h1>
      </section>

      {/* Founder letter */}
      <section
        className={`${CARD} p-6 sm:p-8 relative overflow-hidden space-y-8`}
      >
        <div className="relative z-10 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-3">
              <Icon name="pencil" className="w-7 h-7 text-emerald-600" />
              <h2 className="text-xl font-bold text-slate-900">
                The Story Behind the Screen
              </h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold flex items-center gap-1">
              <Icon name="user" className="w-3.5 h-3.5" /> Solo Builder Dispatch
            </span>
          </div>
          <p className="text-sm text-slate-500">
            A personal chronicle from late-night DRHP analyses to building a
            unified public intelligence terminal.
          </p>
        </div>

        <div className="relative z-10 border-l-4 border-emerald-600 pl-5 py-4 bg-emerald-50/40 rounded-r-xl space-y-3">
          <div className="flex items-center gap-2 text-emerald-700 text-[11px] font-semibold uppercase tracking-wider">
            <Icon name="shieldCheck" className="w-4 h-4" />
            <span>Founder&apos;s Direct Note</span>
          </div>
          <div className="space-y-3 text-slate-800 text-base leading-relaxed">
            <p>
              I&apos;m a retail investor, and like many investors, I used to
              visit multiple websites and sources to research an IPO before
              making an investment decision.
            </p>
            <p>
              Finding everything I needed — from IPO details and financials to
              subscription data, important dates, news, and listing information
              — often meant going through several different websites.
            </p>
            <blockquote className="text-base text-emerald-700 font-bold italic py-1">
              &ldquo;I built IPO Tracer to solve that problem.&rdquo;
            </blockquote>
            <p>
              My goal is to bring the information I look for while researching
              IPOs into a single, simple, and organized platform.
            </p>
            <p>
              IPO Tracer is also a personal learning journey. I&apos;m
              continuously researching, improving the platform, and learning
              something new every day as I build it.
            </p>
            <p className="font-semibold text-slate-900">
              Started with a simple problem I faced as an investor — finding IPO
              information shouldn&apos;t require visiting multiple websites.
            </p>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            { icon: 'users', label: 'By Investors, For Investors' },
            { icon: 'shieldCheck', label: '0 Sponsored Placement' },
            { icon: 'code', label: 'Continuous Daily Sprints' },
          ].map((item) => (
            <div
              key={item.label}
              className="p-3 rounded-lg bg-white border border-slate-200/70 flex items-center gap-2.5"
            >
              <Icon
                name={item.icon}
                className="w-5 h-5 text-emerald-600 flex-shrink-0"
              />
              <span className="text-xs font-semibold text-slate-800">
                {item.label}
              </span>
            </div>
          ))}
        </div>

        <div className="relative z-10 pt-4 border-t border-slate-100 flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="text-base font-bold text-slate-900">
              Retail Investor &amp; Solo Architect
            </div>
            <div className="text-[11px] font-semibold text-slate-500">
              IPO Tracer Labs • Daily Learner
            </div>
          </div>
          <div className="flex items-center gap-2 text-emerald-700 font-semibold text-xs bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100">
            <Icon name="code" className="w-4 h-4" />
            <span>Direct Independent Project</span>
          </div>
        </div>
      </section>

      {/* The contrast */}
      <section className="space-y-6">
        <SectionHeading
          title="The Contrast"
          subtitle="How IPO Tracer transforms tedious fragmented verification into intuitive clarity."
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className={`${CARD} p-6 space-y-4`}>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-rose-50 rounded text-rose-600">
                  <Icon name="layers" className="w-5 h-5" />
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  The Fragmented Reality
                </h3>
              </div>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-rose-50 text-rose-700 whitespace-nowrap">
                Before IPO Tracer
              </span>
            </div>
            <ul className="space-y-4">
              {BEFORE.map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                  <Icon
                    name="x"
                    className="w-5 h-5 text-rose-500 mt-0.5 flex-shrink-0"
                  />
                  <div>
                    <strong className="block text-sm font-semibold text-slate-900">
                      {item.title}
                    </strong>
                    <p className="text-sm text-slate-500">{item.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div
            className={`${CARD} !border-2 !border-emerald-200 p-6 space-y-4`}
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-emerald-50 rounded text-emerald-600">
                  <Icon name="link" className="w-5 h-5" />
                </span>
                <h3 className="text-base font-bold text-emerald-700">
                  The IPO Tracer Approach
                </h3>
              </div>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 whitespace-nowrap">
                What We Deliver
              </span>
            </div>
            <ul className="space-y-4">
              {AFTER.map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                  <Icon
                    name="checkCircle"
                    className="w-5 h-5 text-emerald-600 mt-0.5 flex-shrink-0"
                  />
                  <div>
                    <strong className="block text-sm font-semibold text-slate-900">
                      {item.title}
                    </strong>
                    <p className="text-sm text-slate-500">{item.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Principles */}
      <section className="space-y-6">
        <SectionHeading
          title="What I Believe IPO Tracer Should Be"
          subtitle="The foundational ethics steering every release, feature, and visual indicator."
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PRINCIPLES.map((p) => (
            <div
              key={p.n}
              className={`${CARD} p-6 flex flex-col justify-between hover:border-emerald-300 transition-colors`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xl font-extrabold text-emerald-600/40">
                    {p.n}
                  </span>
                  <span className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                    <Icon name={p.icon} className="w-6 h-6" />
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  {p.title}
                </h3>
                <p className="text-sm text-slate-500 leading-relaxed">
                  {p.text}
                </p>
              </div>
              <div className="pt-4 mt-6 border-t border-slate-100 flex items-center gap-2 text-emerald-700 text-[11px] font-semibold">
                <Icon name="check" className="w-4 h-4" />
                <span>{p.tag}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Feedback */}
      <section className={`${CARD} p-6 sm:p-8`}>
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
            <Icon name="chat" className="w-3.5 h-3.5" />
            <span>Direct Feedback Loop</span>
          </div>
          <h3 className="text-2xl font-bold text-slate-900">
            Have suggestions or want to share feedback?
          </h3>
          <p className="text-sm text-slate-500 leading-relaxed">
            As a solo builder, your suggestions dictate what gets built next.
            Whether you noticed an anomaly in an SME price band, want a specific
            ratio added, or have ideas for new tools, your feedback shapes the
            platform.
          </p>
        </div>
      </section>

      {/* What it is not */}
      <section className="space-y-6">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold mb-1">
            <Icon name="info" className="w-3.5 h-3.5" />
            <span>Clear Expectations</span>
          </div>
          <h2 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">
            What IPO Tracer Is Not
          </h2>
          <p className="text-sm text-slate-500">
            This helps establish the right expectations.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {NOT_LIST.map((c) => (
            <div
              key={c.title}
              className={`${CARD} p-6 flex flex-col justify-between hover:border-slate-300 transition-colors`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="p-2.5 bg-slate-100 text-slate-500 rounded-lg">
                    <Icon name={c.icon} className="w-6 h-6" />
                  </span>
                  <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-slate-50 text-slate-500 border border-slate-200">
                    {c.badge}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  {c.title}
                </h3>
                <p className="text-sm text-slate-500 leading-relaxed">
                  {c.text}
                </p>
              </div>
              <div className="pt-4 mt-6 border-t border-slate-100 flex items-center gap-2 text-slate-500 text-[11px] font-semibold">
                <Icon name="minus" className="w-4 h-4" />
                <span>{c.foot}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Disclaimer */}
      <section className="bg-slate-50 border border-slate-200/70 rounded-2xl p-5 text-slate-500">
        <div className="flex items-start gap-3">
          <Icon
            name="scale"
            className="w-5 h-5 text-slate-500 mt-0.5 flex-shrink-0"
          />
          <div className="space-y-1">
            <div className="text-base font-bold text-slate-900">
              Regulatory &amp; Financial Risk Disclaimer
            </div>
            <p className="text-xs leading-relaxed">
              IPO Tracer is NOT a SEBI-registered investment advisor, research
              analyst, or stock broker. All information, data, analysis,
              timelines, and AI predictions provided on this platform are for
              informational and educational purposes only. Nothing on this
              website constitutes investment advice, financial advice, trading
              advice, or any other advice. IPO investments are subject to market
              risks, including the possible loss of principal. Read all offer
              documents (DRHP/RHP) thoroughly before applying.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
