import Link from "next/link";
import { Code2, Gauge, GitBranch, Globe, Mail, ShieldCheck } from "lucide-react";
import Layout from "@/components/Layout";

export default function About() {
  const features = [
    {
      icon: Code2,
      title: "Deterministic AST parsing",
      description:
        "SELECT statements are parsed in the browser using node-sql-parser without connecting to or executing against any live database.",
    },
    {
      icon: GitBranch,
      title: "Logical execution order",
      description:
        "Maps written SQL clauses into the order a query planner evaluates them: FROM, JOIN, WHERE, GROUP BY, HAVING, and SELECT.",
    },
    {
      icon: Gauge,
      title: "Rule-based optimization checks",
      description:
        "Flags SELECT *, missing LIMIT clauses, nested subqueries, and join patterns so learners know what to review.",
    },
    {
      icon: ShieldCheck,
      title: "Scoped query history",
      description:
        "Signed-in users can store explained queries in MongoDB scoped to their account via signed HttpOnly sessions.",
    },
  ];

  const techStack = [
    "Next.js 15",
    "React 19",
    "TypeScript",
    "Tailwind CSS v4",
    "node-sql-parser",
    "MongoDB & Mongoose",
  ];

  return (
    <Layout currentPage="/about">
      <div className="py-10 md:py-16">
        <div className="container max-w-4xl space-y-12">
          {/* Intro */}
          <section className="pb-8 border-b border-[rgba(31,27,22,0.1)]">
            <h1 className="text-[32px] md:text-[40px] font-medium tracking-[-0.02em] text-[#1f1b16]">
              About SQLSense
            </h1>
            <p className="mt-4 text-[16px] leading-[1.65] text-[#5e554a]">
              SQLSense is a client-side SQL reading workbench built to make
              unfamiliar SELECT queries easy to follow without setting up sample
              schemas or risking production data.
            </p>
          </section>

          {/* How it works */}
          <section>
            <h2 className="text-[20px] font-medium text-[#1f1b16] mb-5">
              How it works
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {features.map(feature => {
                const Icon = feature.icon;
                return (
                  <div key={feature.title} className="surface-card p-5">
                    <div className="flex items-center gap-2.5 mb-2.5">
                      <Icon
                        className="w-4 h-4 text-[#5e554a] shrink-0"
                        strokeWidth={1.5}
                      />
                      <h3 className="text-[15px] font-medium text-[#1f1b16]">
                        {feature.title}
                      </h3>
                    </div>
                    <p className="text-[14px] leading-[1.6] text-[#5e554a]">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Tech Stack */}
          <section>
            <h2 className="text-[20px] font-medium text-[#1f1b16] mb-5">
              Built with
            </h2>
            <div className="surface-card p-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {techStack.map(tech => (
                  <div
                    key={tech}
                    className="rounded-lg bg-[#f7f4ee] border border-[rgba(31,27,22,0.08)] px-3 py-2.5 text-[13px] font-mono text-[#1f1b16]"
                  >
                    {tech}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Author */}
          <section>
            <h2 className="text-[20px] font-medium text-[#1f1b16] mb-5">
              Author
            </h2>
            <div className="surface-card p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div>
                <h3 className="text-[18px] font-medium text-[#1f1b16]">
                  Prosun Banerjee
                </h3>
                <p className="text-[14px] text-[#5e554a] mt-1">
                  Software developer building practical developer tools.
                </p>
              </div>
              <div className="flex flex-wrap md:flex-nowrap items-center gap-2.5 shrink-0">
                <a
                  href="https://probanjee.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary h-9 px-3.5 text-[13px] whitespace-nowrap"
                >
                  <Globe className="w-4 h-4" strokeWidth={1.5} />
                  <span>Portfolio</span>
                </a>
                <a
                  href="mailto:prosunbanerjee8@gmail.com"
                  className="btn-secondary h-9 px-3.5 text-[13px] whitespace-nowrap"
                >
                  <Mail className="w-4 h-4" strokeWidth={1.5} />
                  <span>Email</span>
                </a>
                <a
                  href="https://github.com/probanjee"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary h-9 px-3.5 text-[13px] whitespace-nowrap"
                >
                  GitHub
                </a>
                <a
                  href="https://www.linkedin.com/in/prosun-banerjee-545942293/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary h-9 px-3.5 text-[13px] whitespace-nowrap"
                >
                  LinkedIn
                </a>
              </div>
            </div>
          </section>

          {/* Closing action */}
          <section className="surface-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-[18px] font-medium text-[#1f1b16]">
                Try a query in the workbench
              </h2>
              <p className="text-[14px] text-[#5e554a] mt-1">
                Paste any SELECT query to inspect clauses and execution order.
              </p>
            </div>
            <Link href="/" className="btn-primary h-10 px-4 text-[14px]">
              Open workbench
            </Link>
          </section>
        </div>
      </div>
    </Layout>
  );
}
