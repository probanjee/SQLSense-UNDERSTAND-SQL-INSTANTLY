"use client";

import Link from "next/link";
import { ArrowUpRight, Copy } from "lucide-react";
import { toast } from "sonner";
import Layout from "@/components/Layout";
import { SqlCodeBlock } from "@/components/SqlCodeBlock";

interface SqlExample {
  id: number;
  title: string;
  query: string;
  explanation: string;
}

const EXAMPLE_GROUPS: Array<{
  title: string;
  subtitle: string;
  items: SqlExample[];
}> = [
  {
    title: "Beginner",
    subtitle: "Single-table projection, filtering, and sorting",
    items: [
      {
        id: 1,
        title: "Simple SELECT",
        query: "SELECT * FROM users;",
        explanation: "Retrieves all columns and rows from the users table.",
      },
      {
        id: 2,
        title: "SELECT with WHERE",
        query: "SELECT name, email FROM users WHERE age > 18;",
        explanation: "Retrieves names and emails of users older than 18 years.",
      },
      {
        id: 3,
        title: "ORDER BY",
        query: "SELECT * FROM products ORDER BY price DESC;",
        explanation:
          "Lists all products sorted by price in descending order.",
      },
    ],
  },
  {
    title: "Intermediate",
    subtitle: "Table joins and grouped aggregate summaries",
    items: [
      {
        id: 4,
        title: "INNER JOIN",
        query:
          "SELECT u.name, o.order_id FROM users u INNER JOIN orders o ON u.id = o.user_id;",
        explanation:
          "Joins users and orders tables to show user names with their order IDs.",
      },
      {
        id: 5,
        title: "GROUP BY with COUNT",
        query: "SELECT category, COUNT(*) FROM products GROUP BY category;",
        explanation: "Counts products in each category by grouping results.",
      },
      {
        id: 6,
        title: "LEFT JOIN with aggregation",
        query:
          "SELECT u.name, COUNT(o.id) FROM users u LEFT JOIN orders o ON u.id = o.user_id GROUP BY u.name;",
        explanation:
          "Shows each user and their order count, including users with no orders.",
      },
    ],
  },
  {
    title: "Advanced",
    subtitle: "Subqueries, group filters, and window functions",
    items: [
      {
        id: 7,
        title: "Subquery with IN",
        query:
          "SELECT * FROM users WHERE id IN (SELECT user_id FROM orders WHERE total > 1000);",
        explanation:
          "Finds users who have placed orders totaling more than 1000.",
      },
      {
        id: 8,
        title: "JOIN with HAVING filter",
        query:
          "SELECT u.name, COUNT(o.id) as order_count, SUM(o.total) as total_spent FROM users u LEFT JOIN orders o ON u.id = o.user_id GROUP BY u.id HAVING COUNT(o.id) > 5;",
        explanation:
          "Shows users with more than 5 orders and their total spending.",
      },
      {
        id: 9,
        title: "Window function",
        query:
          "SELECT name, salary, ROW_NUMBER() OVER (ORDER BY salary DESC) as rank FROM employees;",
        explanation: "Ranks employees by salary without collapsing rows.",
      },
    ],
  },
];

export default function Examples() {
  const handleCopy = async (query: string) => {
    try {
      await navigator.clipboard.writeText(query);
      toast.success("Query copied to clipboard.");
    } catch {
      toast.error("Unable to copy query.");
    }
  };

  return (
    <Layout currentPage="/examples">
      <div className="py-10 md:py-14">
        <div className="container">
          <div className="mb-10 pb-6 border-b border-[rgba(31,27,22,0.1)]">
            <h1 className="text-[32px] md:text-[36px] font-medium tracking-[-0.02em] text-[#1f1b16]">
              SQL examples
            </h1>
            <p className="mt-2 text-[16px] text-[#5e554a] max-w-2xl">
              Explore common SELECT patterns from simple filters to window
              functions, then open any query directly in the workbench.
            </p>
          </div>

          <div className="space-y-12">
            {EXAMPLE_GROUPS.map(group => (
              <section key={group.title}>
                <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 mb-5">
                  <h2 className="text-[20px] font-medium text-[#1f1b16]">
                    {group.title}
                  </h2>
                  <p className="text-[13px] text-[#7b7266]">{group.subtitle}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {group.items.map(example => (
                    <article
                      key={example.id}
                      className="surface-card p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <h3 className="text-[15px] font-medium text-[#1f1b16]">
                            {example.title}
                          </h3>
                          <span className="font-mono text-[11px] text-[#7b7266] tabular-nums">
                            #{String(example.id).padStart(2, "0")}
                          </span>
                        </div>
                        <SqlCodeBlock code={example.query} className="mb-3" />
                        <p className="text-[14px] leading-[1.55] text-[#5e554a]">
                          {example.explanation}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-3 border-t border-[rgba(31,27,22,0.08)]">
                        <button
                          type="button"
                          onClick={() => handleCopy(example.query)}
                          className="btn-secondary h-9 px-3 text-[13px] flex-1"
                        >
                          <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>Copy</span>
                        </button>
                        <Link
                          href={`/?query=${encodeURIComponent(example.query)}`}
                          className="btn-primary h-9 px-3 text-[13px] flex-1"
                        >
                          <span>Explain</span>
                          <ArrowUpRight
                            className="w-3.5 h-3.5"
                            strokeWidth={1.5}
                          />
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
