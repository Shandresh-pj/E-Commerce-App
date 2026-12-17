export type ProductType = 'simple' | 'variant' | 'single';

export type StockStatus =
  | 'in_stock'
  | 'low_stock'
  | 'critical_stock'
  | 'out_of_stock';

export type ExpiryStatus = 'valid' | 'expiring_soon' | 'expired' | 'none';

export interface ProductCreator {
  id: number;
  name: string;
  email: string;
  mobilenumber?: string;
  userType?: string;
  status?: string;
  [key: string]: unknown;
}

export interface ProductAttribute {
  Id: number;
  CompanyId?: number;
  AttributeNameCode?: string;
  Name: string;
  [key: string]: unknown;
}

export interface ProductAttributeValue {
  Id: number;
  CompanyId?: number;
  ProductAttributeId: number;
  AttributeValueCode?: string;
  Name: string;
  [key: string]: unknown;
}

export interface ProductAttributeDetail {
  Id: number;
  ProductId: number;
  ProductAttributeId: number;
  ProductAttributeValueId: number;
  AttributeName: string;
  AttributeValue: string;
}

export interface ProductVariant {
  Id: number;
  CompanyId: number;
  ProductId: number;
  Barcode: string;
  Price: string | number;
  Stock: number;
  ProductAttributeId: number;
  ProductAttributeValueId: number;
  Mrp?: string | number;
  compare_at_price?: string | number;
  ProductAttribute?: ProductAttribute;
  ProductAttributeValue?: ProductAttributeValue;
  [key: string]: unknown;
}

export interface ProductUnitConversion {
  id: number;
  product_id: number;
  category?: string;
  unit_name: string;
  unit_symbol?: string;
  conversion_to_base?: string;
  is_sale_unit?: boolean;
  is_purchase_unit?: boolean;
}

export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: string | number;
  retail_price?: string | number | null;
  wholesale_price?: string | number | null;
  dealer_price?: string | number | null;
  selling_price?: string | number | null;
  compare_at_price?: string | number | null;
  mrp?: string | number | null;
  barcode?: string | null;
  image: string | null;
  images: string[] | null;
  video?: string | null;
  videos?: string[];
  category: string;
  category_id?: number | null;
  base_unit?: string | null;
  unit?: string | null;
  weight?: string | null;
  product_type: ProductType;
  stock: number;
  stock_in_hand: number;
  status: 'active' | 'inactive' | string;
  approval_status?: string;
  low_stock_threshold?: number | null;
  critical_stock_threshold?: number | null;
  manufacture_date?: string | null;
  expiry_date?: string | null;
  rating?: number | string | null;
  avg_rating?: number | string | null;
  review_count?: number | null;
  variants: ProductVariant[];
  ProductAttributes?: ProductAttribute[];
  ProductAttributeValues?: ProductAttributeValue[];
  Attributes?: ProductAttributeDetail[];
  unitConversions?: ProductUnitConversion[];
  creator?: ProductCreator;
  [key: string]: unknown;
}

export interface PaginationMeta {
  totalRecords: number;
  totalPages: number;
  currentPage: number;
  limit: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ProductApiResponse {
  success: boolean;
  message?: string;
  data: Product[];
  pagination?: PaginationMeta;
}

export interface ProductDetailApiResponse {
  success: boolean;
  message?: string;
  data: Product;
}
