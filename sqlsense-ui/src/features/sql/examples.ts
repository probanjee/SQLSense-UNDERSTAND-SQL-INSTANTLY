export interface SqlExample {
  id: number;
  title: string;
  query: string;
  explanation: string;
}

export interface ExampleGroup {
  title: string;
  subtitle: string;
  items: SqlExample[];
}

export const EXAMPLE_GROUPS: ExampleGroup[] = [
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

export const ALL_SQL_EXAMPLES: SqlExample[] = EXAMPLE_GROUPS.flatMap(
  group => group.items,
);
