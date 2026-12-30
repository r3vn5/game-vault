import Link from "next/link";

const entries = [
  { version: "2.0.0", date: "30 ديسمبر 2026", kind: "إعادة تصميم", title: "إعادة بناء تجربة Game Vault", details: ["واجهة رئيسية جديدة بتصميم داكن وهوية بصرية أوضح.", "تحسين عرض مكتبة الألعاب والبحث على الهاتف وسطح المكتب.", "إضافة صفحة مستقلة لسجل التغييرات."] },
  { version: "1.4.0", date: "27 ديسمبر 2026", kind: "تحسينات", title: "تطوير صفحات الحساب والمجتمع", details: ["تحسين الملف الشخصي والمكتبة.", "تطوير تدفق الأصدقاء والمتابعة والرسائل.", "تحسينات على عرض معلومات الألعاب."] },
  { version: "1.3.0", date: "26 ديسمبر 2026", kind: "بيانات الألعاب", title: "تحسين مصادر بيانات الألعاب", details: ["دمج بيانات IGDB مع إثراء RAWG.", "فصل التقييمات ومصادرها لتكون أوضح.", "تحسين حفظ بيانات الألعاب الموجودة مسبقاً."] },
];
export default function UpdatesPage() {
  return <main className="min-h-screen bg-[var(--color-bg-primary)] text-white px-5 py-8 sm:px-8"><div className="mx-auto max-w-4xl">
    <div className="flex items-center justify-between gap-4 border-b border-[var(--color-border)] pb-5"><Link href="/" className="text-sm text-[var(--color-text-secondary)] hover:text-white">← العودة إلى Game Vault</Link><span className="text-xs tracking-[.18em] text-[var(--color-accent)]">CHANGELOG</span></div>
    <header className="py-16"><p className="text-xs tracking-[.2em] text-[var(--color-accent)]">THE PROJECT EVOLVES</p><h1 className="mt-4 text-5xl font-black tracking-tight sm:text-7xl">التغييرات<span className="text-[var(--color-accent)]">.</span></h1><p className="mt-5 max-w-xl text-sm leading-8 text-[var(--color-text-secondary)]">كل تحديث، إصلاح وتحسين في Game Vault — موثق حتى تعرف شنو تغير وليش.</p></header>
    <div className="space-y-5 border-r border-[var(--color-border)] pr-5 sm:pr-8">{entries.map(entry => <article key={entry.version} className="relative rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-5 sm:p-7">
      <span className="absolute -right-[27px] top-8 h-3 w-3 rounded-full border-2 border-[var(--color-bg-primary)] bg-[var(--color-accent)] sm:-right-[40px]" />
      <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--color-text-secondary)]"><span className="rounded-full border border-[var(--color-border)] px-2.5 py-1 text-[var(--color-accent)]">v{entry.version}</span><span>{entry.date}</span><span>·</span><span>{entry.kind}</span></div>
      <h2 className="mt-5 text-xl font-bold sm:text-2xl">{entry.title}</h2><ul className="mt-4 space-y-3 text-sm leading-7 text-[var(--color-text-secondary)]">{entry.details.map(detail => <li key={detail} className="flex gap-3"><span className="text-[var(--color-accent)]">✦</span>{detail}</li>)}</ul>
    </article>)}</div>
    <footer className="mt-16 border-t border-[var(--color-border)] pt-6 text-xs text-[var(--color-text-secondary)]">GAME VAULT · BUILDING THE GAME JOURNAL</footer>
  </div></main>;
}
