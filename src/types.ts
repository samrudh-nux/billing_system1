export interface Product {
  product_id: string;
  product_name: string;
  price: number;
  stock_quantity: number;
  category: string;
}

export interface Bill {
  bill_id: number;
  customer_name: string;
  customer_phone: string;
  bill_date: string;
  subtotal: number;
  gst_rate: number;
  gst: number;
  total: number;
}

export interface BillItem {
  item_id: number;
  bill_id: number;
  product_id: string;
  product_name: string;
  quantity: number;
  price: number;
  amount: number;
}

export interface DashboardStats {
  totalRevenue: number;
  totalBillsCount: number;
  totalProductsCount: number;
  lowStockCount: number;
  salesByDate: { date: string; amount: number; count: number }[];
  categorySales: { name: string; value: number }[];
}
