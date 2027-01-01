/**
 * Home page content, EN + TR side by side.
 *
 * Kept out of i18n.ts because most of it is structured data (Q&A, skills,
 * career nodes) rather than flat UI strings. Every number here comes from
 * the profile brief; do not add figures that aren't backed by it.
 * Turkish copy is written to read naturally, not as a translation.
 */
import type { Lang } from '@lib/i18n';

type L10n = Record<Lang, string>;
export const pick = (v: L10n | string, lang: Lang): string => (typeof v === 'string' ? v : v[lang]);

export const copy = {
  hero: {
    hi: { en: "Hi, I'm Kaan", tr: 'Merhaba, ben Kaan' },
    title: { en: 'AI-Native Developer', tr: 'AI-Native Developer' },
    lede: {
      en: 'I work together with AI agents. We run the whole process as a team, from the first idea to release.',
      tr: 'Yapay zekâ ajanlarıyla birlikte çalışıyorum. Fikirden yayına kadar bütün süreci uçtan uca beraber yönetiyoruz.',
    },
    stats: [
      { n: { en: '30+', tr: '30+' }, l: { en: 'Projects', tr: 'Proje' } },
      { n: { en: '6+ yrs', tr: '6+ yıl' }, l: { en: 'Experience', tr: 'Deneyim' } },
    ],
    now: { en: 'Currently Working On', tr: 'Üzerine Çalışıyorum' },
    nowTags: { en: ['Game', 'Defense', 'Strategy'], tr: ['Oyun', 'Savunma', 'Strateji'] },
    nowFreelance: { en: '2 Freelance Projects', tr: '2 Freelance Proje' },
    nowPrivate: { en: 'Private', tr: 'Gizli' },
    nowLink: { en: 'View Project', tr: 'Projeyi Gör' },
    stackNew: { en: 'New Tech Stack', tr: 'New Tech Stack' },
    stackOld: { en: 'Old Tech Stack', tr: 'Old Tech Stack' },
    faster: { en: 'Faster!', tr: 'Daha hızlı!' },
    photoNote: { en: 'building things that help people\u00a0:)', tr: 'insanlara yararlı projeler peşinde\u00a0:)' },
  },
  ask: {
    title: { en: 'About me', tr: 'Hakkımda' },
  },
  method: {
    title: { en: 'How I use AI', tr: 'Yapay zekâyı nasıl kullanıyorum' },
    body: [
      {
        en: "I work with agents. I hand each one a different job: one writes code, one tests, one researches. I use context engineering to give them only what the job needs, which keeps token use low. I keep trying new tools as they come out, and I also make audio, video and images with AI.",
        tr: "Ajanlarla çalışıyorum. Her birine ayrı bir iş veriyorum: biri kod yazıyor, biri test ediyor, biri araştırıyor. Kontekst mühendisliğiyle ajana yalnızca işine yarayan bilgiyi veriyor, böylece token kullanımını düşük tutuyorum. Yeni çıkan teknolojileri sürekli deniyorum; yapay zekâyla ses, video ve görsel de üretiyorum.",
      },
    ],
    studio: {
      aria: { en: 'Animated map of how I work with AI: me, the agents I hand work to, their tools, the code, my projects and the people who use them.', tr: 'Yapay zekâyla nasıl çalıştığımın hareketli haritası: ben, işi verdiğim ajanlar, araçları, yazdığım kod, projelerim ve onları kullanan insanlar.' },
      stages: [
        { en: 'Me', tr: 'Ben' },
        { en: 'MCP + Skills', tr: "MCP + Skill'ler" },
        { en: 'Agents', tr: 'Ajanlar' },
        { en: 'Modes', tr: 'Modlar' },
        { en: 'Code', tr: 'Kod' },
        { en: 'Projects', tr: 'Projeler' },
        { en: 'End User', tr: 'Son kullanıcı' },
      ],
      hint: { en: 'Tap an agent to see its path', tr: 'Yolunu görmek için bir ajana dokun' },
      // Labels that change with the language (keyed by node id); names of tools stay as they are.
      names: {
        local: { en: 'Local LLMs', tr: "Yerel LLM'ler" },
        'hub-skills': { en: 'Skills + Memory', tr: "Skill'ler + Hafıza" },
        'hub-langs': { en: 'Languages', tr: 'Diller' },
        'hub-infra': { en: 'Engines & Deployment', tr: 'Motorlar & Yayın' },
        'hub-outputs': { en: 'Projects', tr: 'Projeler' },
        'hub-users': { en: 'End User', tr: 'Son kullanıcı' },
        'o-soft': { en: 'Software', tr: 'Yazılımlar' },
        'o-games': { en: 'Games', tr: 'Oyunlar' },
        'o-auto': { en: 'Automations', tr: 'Otomasyonlar' },
        'u-users': { en: 'Users', tr: 'Kullanıcılar' },
        'u-customers': { en: 'Customers', tr: 'Müşteriler' },
        'u-biz': { en: 'Businesses', tr: 'İşletmeler' },
      },
    },
  },
  career: {
    title: { en: 'My Journey', tr: 'Yolculuğum' },
    now: { en: 'NOW', tr: 'ŞU AN' },
    prev: { en: 'Previous step', tr: 'Önceki adım' },
    next: { en: 'Next step', tr: 'Sonraki adım' },
    step: { en: 'Step', tr: 'Adım' },
    projects: { en: 'Projects from this period', tr: 'Bu dönemden projeler' },
  },
  skills: {
    title: { en: 'Tech Stack', tr: 'Tech Stack' },
    fresh: { en: 'New Tech Stack', tr: 'New Tech Stack' },
    old: { en: 'Old Tech Stack', tr: 'Old Tech Stack' },
  },
  projects: {
    title: { en: 'My Projects', tr: 'Projelerim' },
    all: { en: 'All projects', tr: 'Tüm projeler' },
    swipe: { en: 'Swipe', tr: 'Kaydır' },
  },
  github: {
    title: { en: 'My Past Year on GitHub', tr: "GitHub'da Son 12 Ay" },
    total: { en: 'contributions in the last year', tr: 'son bir yılda katkı' },
    active: { en: 'active days', tr: 'aktif gün' },
    streak: { en: 'longest streak', tr: 'en uzun seri' },
    busiest: { en: 'busiest day', tr: 'en yoğun gün' },
    days: { en: 'days', tr: 'gün' },
    one: { en: 'contribution', tr: 'katkı' },
    many: { en: 'contributions', tr: 'katkı' },
    none: { en: 'No contributions', tr: 'Katkı yok' },
    less: { en: 'Less', tr: 'Az' },
    more: { en: 'More', tr: 'Çok' },
    updated: { en: 'Updated', tr: 'Güncellendi' },
    profile: { en: 'GitHub profile →', tr: 'GitHub profilim →' },
  },
  writing: {
    title: { en: 'Blog Posts', tr: 'Blog Yazıları' },
    all: { en: 'All posts →', tr: 'Tüm yazılar →' },
  },
  contact: {
    title: { en: "Let's work together", tr: 'Birlikte çalışalım' },
    lede: { en: 'Write to me if you want to do a project together, or just to say hi.', tr: 'Birlikte bir proje yapmak ya da sadece merhaba demek istersen yaz.' },
    send: { en: 'Send me an email', tr: 'E-posta gönder' },
    copy: { en: 'Copy', tr: 'Kopyala' },
    copied: { en: 'Copied', tr: 'Kopyalandı' },
    selected: { en: 'Selected', tr: 'Seçildi' },
    email: { en: 'Email', tr: 'E-posta' },
    location: { en: 'Location', tr: 'Konum' },
    place: { en: 'Istanbul, Türkiye · GMT+3', tr: 'İstanbul, Türkiye · GMT+3' },
    socials: { en: 'Elsewhere', tr: 'Sosyal' },
    note: { en: 'good ideas start with a message :)', tr: 'iyi fikirler bir mesajla başlar :)' },
  },
  resume: {
    title: { en: 'Resume', tr: 'Özgeçmiş' },
    metaDescription: { en: 'Resume of Kaan Usta, AI-native developer in Istanbul.', tr: "Kaan Usta'nın özgeçmişi; İstanbul'da yaşayan bir geliştirici." },
    print: { en: 'Download PDF', tr: 'PDF indir' },
    summary: {
      en: "AI-native developer in Istanbul, freelancing since January 2026. I build web, mobile, desktop and game projects together with AI agents: I plan the work, split it between them, and check the result with tests and CI guards I wrote myself. Since June 2026 that includes Patimania, a pet-services marketplace. Before that I spent six years making games in Unity.",
      tr: "İstanbul'da yaşayan bir geliştiriciyim, Ocak 2026'dan beri freelance çalışıyorum. Yapay zekâ ajanlarıyla birlikte web, mobil, masaüstü ve oyun projeleri geliştiriyorum: işi planlayıp ajanlara bölüyor, sonucu kendi yazdığım testler ve CI nöbetçileriyle denetliyorum. Haziran 2026'dan beri bir pet hizmetleri pazaryeri olan Patimania da bu projelerden biri. Öncesinde altı yıl Unity ile oyun geliştirdim.",
    },
    experience: { en: 'Experience', tr: 'Deneyim' },
    education: { en: 'Education', tr: 'Eğitim' },
    skills: { en: 'Tech Stack', tr: 'Tech Stack' },
    tests: { en: 'Assessments', tr: 'Testler' },
    tests_note: { en: 'TestGorilla, September 2026 · percentile among all test takers', tr: 'TestGorilla, Eylül 2026 · tüm katılımcılar arasındaki yüzdelik dilim' },
    languages: { en: 'Languages', tr: 'Diller' },
    languagesValue: { en: 'Turkish · English', tr: 'Türkçe · İngilizce' },
    links: { en: 'Links', tr: 'Bağlantılar' },
    patimaniaTitle: { en: 'Patimania · since June 2026', tr: "Patimania · Haziran 2026'dan beri" },
    patimania: [
      {
        en: 'Designed and built the product: NestJS API (32 modules), Next.js website (128 routes), React Native + Expo app (45 screens), business and admin panels.',
        tr: 'Ürünü tasarlayıp geliştirdim: NestJS API (32 modül), Next.js web sitesi (128 sayfa), React Native + Expo uygulaması (45 ekran), işletme ve yönetim panelleri.',
      },
      {
        en: 'PostgreSQL + PostGIS data model with 68 tables; double booking blocked in the database with an EXCLUDE constraint; escrow money flow with an append-only ledger.',
        tr: '68 tabloluk PostgreSQL + PostGIS veri modeli; çift rezervasyonu veritabanında engelleyen EXCLUDE kısıtı; yalnız eklenebilir defterli Ödeme Güvencesi akışı.',
      },
      {
        en: 'AI-assisted development with Claude Code, checked by 76 end-to-end test suites (3,900 assertions), 7 CI guard scripts and 102 written decision records.',
        tr: 'Claude Code ile yapay zekâ destekli geliştirme; 76 uçtan uca test paketi (3.900 doğrulama), 7 CI nöbetçisi ve yazıya geçmiş 102 karar kaydıyla denetim.',
      },
      {
        en: 'Docker on a server in Türkiye, a staging-to-production pipeline and OTA mobile releases. Soft launch: real payments off, app in Google Play closed testing and TestFlight.',
        tr: "Türkiye'deki sunucuda Docker, staging'den prod'a yayın hattı ve OTA mobil güncellemeler. Ön yayın: gerçek ödeme kapalı, uygulama Google Play kapalı testinde ve TestFlight'ta.",
      },
    ],
  },
  sources: {
    method: { en: 'How I use AI', tr: 'Yapay zekâ' },
    career: { en: 'Career', tr: 'Kariyer' },
    skills: { en: 'Tech Stack', tr: 'Tech Stack' },
    games: { en: 'Games', tr: 'Oyunlar' },
    contact: { en: 'Contact', tr: 'İletişim' },
  },
} as const;

export type SectionId = keyof typeof copy.sources;

/** Pre-written questions and answers for the ask box. */
export const QA: { id: string; q: L10n; a: L10n; stats?: Record<Lang, string[]>; src: SectionId[] }[] = [
  {
    id: 'what',
    q: { en: 'What do I do?', tr: 'Ne yapıyorum?' },
    a: {
      en: "I build web, mobile and game projects together with AI agents. I plan the work, split it between agents, then review and test what comes back. I've been freelancing since January 2026.",
      tr: "Yapay zekâ ajanlarıyla birlikte web, mobil ve oyun projeleri geliştiriyorum. İşi ben planlayıp ajanlara bölüyorum, çıkan sonucu inceleyip test ediyorum. Ocak 2026'dan beri freelance çalışıyorum.",
    },
    stats: { en: ['30+ projects', '6+ yrs experience'], tr: ['30+ proje', '6+ yıl deneyim'] },
    src: ['career'],
  },
  {
    id: 'now',
    q: { en: 'What am I working on?', tr: 'Şu an ne üzerinde çalışıyorum?' },
    a: {
      en: "Mini Crowns, a five-lane castle defense game in Unity 6. I use Claude Code with Unity MCP inside the editor and Meshy AI in the art pipeline. Alongside it I have two private freelance projects.",
      tr: "Mini Crowns: Unity 6 ile geliştirdiğim beş şeritli bir kale savunma oyunu. Editörde Unity MCP ile Claude Code'u, sanat tarafında Meshy AI'ı kullanıyorum. Yanında gizli iki freelance proje daha var.",
    },
    src: [],
  },
  {
    id: 'skills',
    q: { en: 'What are my skills?', tr: 'Yeteneklerim neler?' },
    a: {
      en: "Running AI agents: splitting a big job between them, giving each the right context, connecting tools through MCP and writing skills for work I repeat. Six years of building games and software helps me judge what they produce.",
      tr: "Yapay zekâ ajanlarını yönetmek: büyük bir işi ajanlara bölmek, her birine doğru konteksti vermek, MCP ile araçları bağlamak ve tekrar eden işler için skill yazmak. Altı yıldır oyun ve yazılım geliştirdiğim için çıkan işin iyi olup olmadığını da görebiliyorum.",
    },
    src: ['skills'],
  },
  {
    id: 'stack',
    q: { en: "What's my stack?", tr: 'Hangi teknolojileri kullanıyorum?' },
    a: {
      en: "These days mostly agents: Claude Code, Codex, Gemini and local models with Ollama, connected to my tools through MCP. Underneath are the things I know from before: TypeScript, Next.js, NestJS, PostgreSQL, React Native, C# and Unity.",
      tr: "Artık ağırlık ajanlarda: Claude Code, Codex, Gemini ve Ollama ile yerel modeller; hepsini MCP ile araçlarıma bağlıyorum. Altında eskiden beri kullandıklarım var: TypeScript, Next.js, NestJS, PostgreSQL, React Native, C# ve Unity.",
    },
    src: ['skills'],
  },
  {
    id: 'ai',
    q: { en: 'How do I use AI?', tr: 'Yapay zekâyı nasıl kullanıyorum?' },
    a: {
      en: "I give agents different jobs and run them side by side. Context engineering keeps token use low, and my own skills cover the work I repeat. I also make audio, video and images with AI. What goes live is my decision.",
      tr: "Ajanlara farklı işler verip aynı anda çalıştırıyorum. Kontekst mühendisliğiyle token kullanımını düşürüyor, tekrar eden işleri kendi yazdığım skill'lere bırakıyorum. Ses, video ve görsel de üretiyorum. Neyin yayına çıkacağına ben karar veriyorum.",
    },
    src: ['method'],
  },
  {
    id: 'story',
    q: { en: "What's my story?", tr: 'Kısaca hikayem' },
    a: {
      en: "I studied Digital Game Design at İstinye University and made games in Unity, including Brick Game and Orbs of The Power. After working on retail systems at a grocery chain, I went freelance in January 2026. Now I work with AI agents and want to build projects that can help people.",
      tr: "İstinye Üniversitesi'nde Dijital Oyun Tasarımı okudum, Unity ile Brick Game ve Orbs of The Power gibi oyunlar yaptım. Bir market zincirinde perakende sistemleri üzerinde çalıştıktan sonra Ocak 2026'da freelance çalışmaya başladım. Şimdi yapay zekâ ajanlarıyla çalışıyor, insanlara yararlı olabilecek projeler yapmak istiyorum.",
    },
    src: ['career', 'games'],
  },
  {
    id: 'contact',
    q: { en: 'How can you reach me?', tr: 'Bana nasıl ulaşabilirsin?' },
    a: {
      en: "Email works best: kaanekimoz@gmail.com. I'm in Istanbul (GMT+3). For my CV or availability, just ask; LinkedIn and GitHub are below.",
      tr: "En kolayı e-posta: kaanekimoz@gmail.com. İstanbul'dayım (GMT+3). Özgeçmiş ya da müsaitlik için yazman yeterli; LinkedIn ve GitHub aşağıda.",
    },
    src: ['contact'],
  },
];

export const SKILL_GROUPS: { id: string; label: L10n; color: string; items: string[] }[] = [
  { id: 'ai', label: { en: 'AI', tr: 'Yapay zekâ' }, color: '#3d7bff', items: ['Claude Code', 'MCP', 'Anthropic API', 'Ollama', 'Agent skills'] },
  { id: 'lang', label: { en: 'Languages', tr: 'Diller' }, color: '#60a5fa', items: ['TypeScript', 'JavaScript', 'C#', 'SQL', 'HTML/CSS'] },
  { id: 'back', label: { en: 'Backend', tr: 'Arka uç' }, color: '#22d3ee', items: ['NestJS', 'Node.js', 'PostgreSQL', 'Prisma', 'PostGIS', 'ASP.NET Core', 'SQL Server'] },
  { id: 'front', label: { en: 'Frontend', tr: 'Ön yüz' }, color: '#818cf8', items: ['React', 'Next.js', 'Tailwind', 'Astro', 'Storybook'] },
  { id: 'mob', label: { en: 'Mobile', tr: 'Mobil' }, color: '#a78bfa', items: ['React Native', 'Expo', 'Reanimated', 'NativeWind'] },
  { id: 'ops', label: { en: 'DevOps', tr: 'DevOps' }, color: '#2dd4bf', items: ['Docker', 'GitHub Actions', 'nginx', 'Azure', 'Cloudflare', 'MinIO'] },
  { id: 'game', label: { en: 'Games', tr: 'Oyun' }, color: '#94a3b8', items: ['Unity', 'Unreal Engine 5', 'MonoGame', 'DOTween'] },
];

/** The agent side of the stack; everything here is also on the AI studio map. */
export const NEW_STACK: { id: string; label: L10n; items: (string | L10n)[] }[] = [
  { id: 'agents', label: { en: 'AI Agents', tr: 'AI Ajanları' }, items: ['Claude Code', 'Codex', 'Antigravity', 'Gemini', 'Copilot', 'Grok'] },
  { id: 'arch', label: { en: 'Agent Architecture', tr: 'Ajan Mimarisi' }, items: [{ en: 'Subagents', tr: "Subagent'lar" }, 'Agent Teams', { en: 'Agent skills', tr: "Agent skill'ler" }, { en: 'Context engineering', tr: 'Kontekst mühendisliği' }, { en: 'Project memory', tr: 'Proje hafızası' }] },
  { id: 'mcp', label: { en: 'MCP Tools', tr: 'MCP Tools' }, items: ['Unity MCP', 'Browser Use', 'Computer Use', 'iOS Simulator', 'macOS MCP', 'Notion'] },
  { id: 'media', label: { en: 'Media & Design', tr: 'Medya ve Tasarım' }, items: ['Higgsfield', 'Meshy', 'Stitch', 'Canva'] },
  { id: 'models', label: { en: 'Models & API', tr: 'Modeller ve API' }, items: ['Anthropic API', 'Ollama', 'Qwen', 'Llama', 'DeepSeek'] },
];

export const EVALS: { name: L10n; value: number }[] = [
  { name: { en: '.NET', tr: '.NET' }, value: 99 },
  { name: { en: 'React', tr: 'React' }, value: 99 },
  { name: { en: 'Artificial intelligence', tr: 'Yapay zekâ' }, value: 99 },
  { name: { en: 'Microsoft Azure', tr: 'Microsoft Azure' }, value: 98 },
  { name: { en: 'English (B2)', tr: 'İngilizce (B2)' }, value: 97 },
];

/** Career nodes. `s`/`e` are fractional years; lane 0 software, 1 games, 2 education. `lab` puts the label above (-1) or below (+1). */
/** Career steps (lane 0 software, 1 games, 2 education). `tools` (four, fanned on hover) and `more` (detail panel only) are keys of TOOLS in CareerSection. */
export const CAREER: { lane: 0 | 1 | 2; s: number; e: number; title: L10n; at: string; when: L10n; d: L10n; tools: string[]; more?: string[]; projects?: string[] }[] = [
  { lane: 2, s: 2020.0, e: 2024.5, title: { en: 'B.Sc. Digital Game Design', tr: 'Dijital Oyun Tasarımı lisansı' }, at: 'İstinye University', when: { en: '2020 — 2024', tr: '2020 — 2024' },
    d: { en: 'Taught entirely in English. Where programming and engines became the focus.', tr: 'Eğitim dili tamamen İngilizceydi. Programlama ve oyun motorları burada asıl odağım oldu.' }, tools: ['unity', 'csharp', 'unrealengine', 'design'], projects: ['still'] },
  { lane: 1, s: 2022.25, e: 2022.5, title: { en: 'Jr. Game Developer', tr: 'Jr. Game Developer' }, at: '208 Studios', when: { en: 'Apr — Jun 2022', tr: 'Nis — Haz 2022' },
    d: { en: 'Hyper-casual games and rapid prototypes, including Draw Rush and Stack Runner.', tr: 'Draw Rush ve Stack Runner dahil hiper-casual oyunlar ve hızlı prototipler.' }, tools: ['unity', 'csharp', 'mobile', 'github'], projects: ['draw-rush', 'stack-runner'] },
  { lane: 1, s: 2022.0, e: 2026.85, title: { en: 'Game Developer', tr: 'Game Developer' }, at: 'Ekimoz Games', when: { en: '2022 — now', tr: '2022 — devam' },
    d: { en: 'Self-published mobile games: publishing, ad mediation and monetisation.', tr: 'Kendi yayımladığım mobil oyunlar: yayıncılık, reklam mediasyonu ve monetizasyon.' }, tools: ['unity', 'csharp', 'googleplay', 'android'], more: ['levelplay', 'iap'], projects: ['brick-game', 'draw-rush'] },
  { lane: 1, s: 2023.33, e: 2023.75, title: { en: 'Unity XR Developer', tr: 'Unity XR Developer' }, at: 'Visionary Spaces', when: { en: 'May — Sep 2023', tr: 'May — Eyl 2023' },
    d: { en: 'VR scenes and games with physics-based mechanics.', tr: 'Fizik tabanlı mekaniklerle VR sahneleri ve oyunları.' }, tools: ['unity', 'csharp', 'xr', 'physics'], projects: ['flex-hit'] },
  { lane: 1, s: 2024.83, e: 2025.83, title: { en: 'Unity Developer', tr: 'Unity Developer' }, at: 'YTÜ DOGDOK', when: { en: 'Nov 2024 — Oct 2025', tr: 'Kas 2024 — Eki 2025' },
    d: { en: 'Core gameplay systems for mobile games in a team of three.', tr: 'Üç kişilik ekipte mobil oyunların temel oynanış sistemleri.' }, tools: ['unity', 'csharp', 'mobile', 'gameplay'], projects: ['orbs-of-the-power'] },
  { lane: 0, s: 2025.83, e: 2026.08, title: { en: 'Retail Technology Specialist', tr: 'Perakende Teknolojileri Uzmanı' }, at: 'Gurmenin Sepeti', when: { en: 'Nov 2025 — Jan 2026', tr: 'Kas 2025 — Oca 2026' },
    d: { en: "Took a grocery chain's POS, barcode and scale systems live across its stores, plus its online sales system.", tr: 'Market zincirinin kasa, barkod ve terazi sistemlerini mağazalarda canlıya aldım; online satış sistemini de yayına açtım.' }, tools: ['pos', 'barcode', 'scale', 'cart'] },
  { lane: 0, s: 2026.0, e: 2026.98, title: { en: 'Freelance Developer', tr: 'Freelance Developer' }, at: 'Freelance', when: { en: 'Jan 2026 — now', tr: 'Oca 2026 — devam' },
    d: { en: 'Web, mobile, desktop and game projects, built together with AI agents.', tr: 'Yapay zekâ ajanlarıyla birlikte geliştirdiğim web, mobil, masaüstü ve oyun projeleri.' }, tools: ['claude', 'mcp', 'nextdotjs', 'unity'], more: ['typescript', 'nestjs', 'postgresql', 'expo', 'react', 'docker', 'githubactions'], projects: ['mini-crowns', 'vowline', 'patimania', 'battery-health', 'ai-usage-tracker', 'storage-health'] },
];

export const PATIMANIA_MODULES =
  'auth users providers services service-types reservations payments disputes cart messages notifications reviews favorites search geo addresses pets media campaigns banners announcements events reports analytics support abuse jobs maintenance platform-settings admin-alerts demo-panel taxi'.split(' ');
