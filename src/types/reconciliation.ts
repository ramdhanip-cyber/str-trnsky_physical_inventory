export interface ReconciliationItem {
  tag_no?: string;
  prd_tag_no?: string;
  /** ERP/system tag retained when counted tag is preferred for display */
  system_tag_no?: string | null;
  /** Tag(s) from counted transactions (Counter Review sys_tag_no) */
  counted_sys_tag_no?: string | null;
  sys_tag_no?: string;
  form: string;
  grade: string;
  size: string;
  finish: string;
  ext_finish: string;
  width: string | number;
  length: string | number;
  location?: string;
  weight?: string | number;
  mill: string;
  heat: string;
  section_desc: string;
  section_id?: number;
  section_ids?: number[];
  section_details?: Array<{
    section_id: number;
    section_desc: string;
    location_desc: string;
    qty: number;
  }>;
  system_qty: number;
  total_qty: number; // Total quantity from database query
  counted_qty: number;
  variance: number;
  difference?: number;
  status: 'Match' | 'Matched' | 'Overcount' | 'Undercount' | 'Not Counted' | 'Counted Not In System' | 'Rechecking in Progress' | 'Rechecked' | 'Orphaned';
  transaction_count?: number;
  teams?: string;
  counters?: string;
  count_type?: string;
  branch?: string;
  warehouse?: string;
  prd_ohd_mat_val?: number;
  prd_ohd_mat_cst?: number;
  is_recheck_item?: boolean;
  recheck_reason?: string;
  marked_by?: string;
  marked_at?: string;
  sections?: string;
  // Additional properties for export functionality
  transaction_id?: string;
  tag_id?: string;
  remarks?: string;
  qty?: number;
  quantity?: number;
  location_id?: string;
  counted_by?: string;
  created_at?: string;
  team_id?: string;
  updated_at?: string;
  checker_count?: string;
  ad_cmts?: string;
  role?: string;
  verified?: string;
  // Quality standards properties
  invt_typ?: string;
  invt_qlty?: string;
  inv_type?: string;
  inv_quality?: string;
  type_description?: string;
  quality_description?: string;
  // Comparison data properties (when item has been compared with checker data)
  checker_qty?: number;
  has_comparison?: boolean;
  // Count sheet tracking fields
  page_number?: string | null;
  serial_number?: string | null;
}

export interface RecheckItem {
  id?: number;
  location_id: number;
  form: string;
  grade: string;
  size: string;
  finish: string;
  ext_finish: string;
  width: string | number;
  length: string | number;
  mill: string;
  heat: string;
  system_qty: number;
  counted_qty: number;
  variance: number;
  status: 'Rechecking in Progress' | 'Rechecked';
  recheck_reason?: string;
  marked_by?: number;
  marked_at?: string;
  rechecked_by?: number;
  rechecked_at?: string;
  recheck_count?: number;
  original_transaction_ids?: string;
}

export interface AdjustmentMarkedItem {
  id: number;
  location_id: number;
  section_id?: number | null;
  form: string;
  grade: string;
  size: string;
  finish: string;
  ext_finish?: string;
  width?: string | number;
  length?: string | number;
  mill?: string;
  heat?: string;
  location?: string;
  type?: string;
  quality?: string;
  system_qty: number;
  counted_qty: number;
  variance: number;
  status: string;
  adjustment_reason?: string;
  marked_by?: number;
  marked_by_name?: string;
  marked_at?: string;
  tag_id?: string;
  sys_tag_no?: string;
  weight?: number | string | null;
  branch?: string;
  warehouse?: string;
  recon_status?: string;
  section_desc?: string;
  transaction_id?: number | null;
  /** System unit cost (prd_ohd_mat_cst) at mark time */
  unit_cost?: number | null;
  /** System total amount (prd_ohd_mat_val) at mark time */
  amount?: number | null;
  adjustment_amount?: number | string | null;
  adjustment_type?: string;
  adjustment_location?: string;
  adjustment_quantity?: number | string | null;
  /** Explicit reconciler choice: Quantity, Amount (Cost), or New Item */
  adj_typ?: 'QTY' | 'AMT' | 'NEW' | null;
  /** System amount before cost edit — used when posting QTY lines */
  original_amount?: number | null;
  item_control_no?: string;
  cost_uom?: string;
}

export interface ReconciliationSummary {
  total_system_items: number;
  total_system_quantity: number;
  total_counted_items?: number;
  total_reconciliation_items?: number;
  totalItems?: number;
  matchedItems?: number;
  discrepancies?: number;
  missingItems?: number;
  items_matched?: number;
  overcounts?: number;
  undercounts?: number;
  not_counted?: number;
  counted_not_in_system?: number;
  rechecking_in_progress?: number;
  rechecked?: number;
  branch?: string;
  warehouse?: string;
  location_id?: string;
  record_date?: string;
}

export interface ReconciliationData {
  summary: ReconciliationSummary;
  items: ReconciliationItem[];
} 