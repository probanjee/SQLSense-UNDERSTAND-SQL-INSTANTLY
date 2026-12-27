import { TableSchema } from "./types";

export const PRACTICE_TABLES = {
  users: {
    name: "users",
    columns: ["id", "name", "email", "country", "age", "plan", "is_active", "created_at"],
  },
  orders: {
    name: "orders",
    columns: ["id", "user_id", "status", "total", "discount", "coupon_code", "order_date"],
  },
  products: {
    name: "products",
    columns: ["id", "sku", "name", "category", "price", "stock", "supplier_id", "discontinued"],
  },
  order_items: {
    name: "order_items",
    columns: ["id", "order_id", "product_id", "quantity", "unit_price"],
  },
  employees: {
    name: "employees",
    columns: ["id", "name", "department_id", "manager_id", "role", "salary", "hire_date", "status"],
  },
  departments: {
    name: "departments",
    columns: ["id", "name", "budget", "location"],
  },
  customers: {
    name: "customers",
    columns: ["id", "name", "city", "tier", "phone", "signup_date"],
  },
  payments: {
    name: "payments",
    columns: ["id", "order_id", "customer_id", "method", "amount", "status", "paid_at"],
  },
  subscriptions: {
    name: "subscriptions",
    columns: ["id", "user_id", "plan_name", "monthly_fee", "status", "started_at", "canceled_at"],
  },
  courses: {
    name: "courses",
    columns: ["id", "title", "topic", "level", "price", "instructor_id"],
  },
  enrollments: {
    name: "enrollments",
    columns: ["id", "user_id", "course_id", "progress_pct", "enrolled_at", "completed_at"],
  },
  tickets: {
    name: "tickets",
    columns: ["id", "user_id", "priority", "status", "assignee_id", "created_at", "resolved_at"],
  },
  shipments: {
    name: "shipments",
    columns: ["id", "order_id", "warehouse_id", "carrier", "cost", "shipped_at", "delivered_at"],
  },
  warehouses: {
    name: "warehouses",
    columns: ["id", "code", "region", "capacity"],
  },
  flights: {
    name: "flights",
    columns: ["id", "flight_no", "origin", "destination", "fare", "duration_mins", "status"],
  },
  bookings: {
    name: "bookings",
    columns: ["id", "flight_id", "passenger_name", "seat_class", "paid_amount", "booked_at"],
  },
  transactions: {
    name: "transactions",
    columns: ["id", "account_id", "tx_type", "amount", "currency", "tx_date", "flagged"],
  },
  sensors: {
    name: "sensors",
    columns: ["id", "device_id", "location", "reading", "unit", "recorded_at", "alert"],
  },
  books: {
    name: "books",
    columns: ["id", "title", "author", "genre", "published_year", "rating", "copies"],
  },
  reviews: {
    name: "reviews",
    columns: ["id", "product_id", "user_id", "rating", "verified", "created_at"],
  },
} as const satisfies Record<string, TableSchema>;

export type PracticeTableKey = keyof typeof PRACTICE_TABLES;

export function pickTables(...keys: PracticeTableKey[]): TableSchema[] {
  return keys.map(key => PRACTICE_TABLES[key]);
}
