import axios from 'axios';
import { getLoginPath } from './appPath';
import { getApiPort } from './runtime';
import { callStratixInfoService, type StratixInfoRequestParams } from '../utils/stratixInfoApi';

// Automatically detect the API base URL from the current window location
const getAPIBaseURL = () => {
  const protocol = window.location.protocol;
  const hostname = window.location.hostname;
  const apiPort = getApiPort();
  const apiBaseURL = `${protocol}//${hostname}:${apiPort}`;

  console.log('API Base URL Debug:', {
    protocol,
    hostname,
    apiPort,
    fullApiBaseURL: apiBaseURL
  });
  
  return apiBaseURL;
};

const API_BASE_URL = getAPIBaseURL();
console.log('Auto-detected API_BASE_URL:', API_BASE_URL);

const defaultOptions = {
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
};

const api = axios.create(defaultOptions);

// Enhanced request interceptor with multiple tokens and headers
api.interceptors.request.use(function (config) {
  const token = localStorage.getItem("token");
  const emailtoken = localStorage.getItem("emailToken");
  const mode = localStorage.getItem("mode");
  const accstring = localStorage.getItem("accstring");
  const name = localStorage.getItem("name");
  const selectedRole = localStorage.getItem("Selected Role");
  const selectedUser = localStorage.getItem("User ID");

  // Set Authorization header for token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Set additional custom headers
  config.headers.token = token ? `${token}` : "";
  config.headers.mode = mode ? `${mode}` : "";
  config.headers.accstring = accstring ? `${accstring}` : "";
  config.headers.name = name ? `${name}` : "";
  config.headers.email = emailtoken ? `${emailtoken}` : "";
  config.headers["x-selected-role"] = selectedRole ? `${selectedRole}` : "";
  config.headers["x-selected-user"] = selectedUser ? `${selectedUser}` : "";

  return config;
});

// Enhanced response interceptor with better error handling
api.interceptors.response.use(
  function (response) {
    return response;
  },
  function (error) {
    if (error?.response?.status === 401) {
      // Clear all authentication data on unauthorized access
      localStorage.setItem("token", "");
      localStorage.setItem("accstring", "");
      localStorage.removeItem('token');
      localStorage.removeItem('emailToken');
      localStorage.removeItem('mode');
      localStorage.removeItem('name');
      window.location.href = getLoginPath();
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (user_name: string, password: string) => 
    api.post('/services/auth/login', { user_name, password }),
  logout: () => api.post('/services/auth/logout'),
  signup: (data: unknown) => api.post('/services/auth/register', data),
  getRoles: () => api.get('/services/roles'),
};

export const servicesAPI = {
  callStratixInfoService: (params: StratixInfoRequestParams) => callStratixInfoService(params),

  // Locations
  getLocations: () => api.get('/services/locations'),
  getLocation: (id: string) => api.get(`/services/locations/${id}`),
  createLocation: (data: unknown) => api.post('/services/locations', data),
  deleteLocation: (id: string) => api.delete(`/services/locations/${id}`),
  checkLocationTransactions: (id: string) => api.get(`/services/locations/${id}/check-transactions`),
  getItemGroups: (locationId: string) => api.get(`/services/locations/${locationId}/item-groups`),
  
  // Sections
  getSections: (locationId: string) => api.get(`/services/sections?location_id=${locationId}`),
  getSection: (sectionId: string) => api.get(`/services/sections/${sectionId}`),
  getSectionCount: (locationId: string) => api.get(`/services/locations/${locationId}/sections`),
  createSection: (data: unknown) => api.post('/services/sections', data),
  deleteSection: (id: string) => api.delete(`/services/sections/${id}`),
  
  // Teams
  getTeams: () => api.get('/services/teams'),
  getTeam: (id: string) => api.get(`/services/teams/${id}`),
  createTeam: (data: unknown) => api.post('/services/teams', data),
  updateTeam: (id: string, data: unknown) => api.put(`/services/teams/${id}`, data),
  deleteTeam: (id: string) => api.delete(`/services/teams/${id}`),
  getTeamsWithMembers: () => api.get('/services/teams-with-members'),
  getTeamTagRange: (teamId: string) => api.get(`/services/teams/${teamId}/tag-range`),
  
  // Items
  getItems: () => api.get('/services/items'),
  getForms: (locationId: string) => api.get(`/services/forms/${locationId}`),
  getCombinations: (params: unknown) => api.get('/services/inventory-analysis', { params }),
  getInventoryDetails: (form: string, params: unknown) => api.get(`/services/inventory-details/${form}`, { params }),
  getInventoryDetailsByTypeQuality: (form: string, params: unknown) => api.get(`/services/inventory-details-type-quality/${form}`, { params }),
  getTotalFormValues: () => api.get('/services/forms/total-values'),
  
  // Users
  getUsers: () => api.get('/services/users'),
  createUser: (data: unknown) => api.post('/services/users', data),
  deleteUser: (id: string) => api.delete(`/services/users/${id}`),
  updateUser: (id: string, data: unknown) => api.post(`/services/users/${id}`, data),
  getRoles: () => api.get('/services/roles'),
  
  // Forms and Assignments
  getAssignedLocations: () => api.get('/services/assigned-locations'),
  getLocationSummary: () => api.get('/services/location-summary'),
  getAssignedItems: (locationId: string) => api.get(`/services/assigned-items/${locationId}`),
  getAssignedItemsTotalAmount: (locationId: string) => api.get(`/services/assigned-items/${locationId}/total-amount`),
  getOverallWeightAndAmount: (branch: string, warehouse: string) => api.get(`/services/overall-weight-amount?branch=${branch}&warehouse=${warehouse}`),
  assignForms: (data: unknown) => api.post('/services/assign-forms', data),
  deleteAssignedItem: (locationId: string, itemId: string) => api.delete(`/services/assigned-items/${locationId}/${itemId}`),
  deleteAssignedLocation: (locationId: string) => api.delete(`/services/assigned-items/${locationId}`),
  assignTeam: (data: unknown) => api.post('/services/assign-team', data),
  unassignTeam: (locationId: string, sectionId: string) => api.delete(`/services/assign-team/${locationId}/${sectionId}`),
  
  // Item Group Analytics
  // getItemGroupAnalytics: (locationId: string) => api.get(`/services/item-group-analytics/${locationId}`),
  
  // Checker and Counter specific
  getCheckerLocations: (userId: string) => api.get(`/services/checker?user_id=${userId}`),
  getCounterLocations: (userId: string) => api.get(`/services/counter?user_id=${userId}`),
  getCheckerSku: (params: unknown) => api.get('/services/checker-sku', { params }),
  getCounterSku: (params: unknown) => api.get('/services/counter-sku', { params }),
  verifyItem: (data: unknown) => api.post('/services/verify-item', data),
  countItem: (data: unknown) => api.post('/services/count-item', data),
  
  // Transactions
  getTransactions: (params: unknown) => api.get('/services/transactions', { params }),
  createTransaction: (data: unknown) => api.post('/services/transactions', data),
  updateTransactionTagId: (transactionId: number, tagId: number) => 
    api.put(`/services/transactions/${transactionId}/tag-id`, { tag_id: tagId }),
  
  // Options and Lookups
  getGrade: (params: unknown) => api.get('/services/grade', { params }),
  getSize: (params: unknown) => api.get('/services/size', { params }),
  getFinish: (params: unknown) => api.get('/services/finish', { params }),
  getExtFinish: (params: unknown) => api.get('/services/extfinish', { params }),
  getWidth: (params: unknown) => api.get('/services/width', { params }),
  getLength: (params: unknown) => api.get('/services/length', { params }),
  getSysTag: (params: unknown) => api.get('/services/sys-tag', { params }),
  getMill: (params: unknown) => api.get('/services/mill', { params }),
  getMillByHeat: (params: unknown) => api.get('/services/mill-by-heat', { params }),
  getHeat: (params: unknown) => api.get('/services/heat', { params }),
  getRemarks: () => api.get('/services/remarks'),
  getProductByTag: (tagNumber: string, options?: { warehouse?: string; location_id?: string | number }) =>
    api.get('/services/product-by-tag', {
      params: {
        tag_number: tagNumber,
        ...(options?.warehouse ? { warehouse: options.warehouse } : {}),
        ...(options?.location_id != null && options.location_id !== ''
          ? { location_id: options.location_id }
          : {}),
      },
    }),
  checkDimensionSegment: (params: unknown) => api.get('/services/check-dimension-segment', { params }),
  
  // Dashboard
  getDashboardAnalytics: () => api.get('/services/dashboard-analytics'),
  
  // Branches and Warehouses
  getBranches: () => api.get('/services/branches'),
  getWarehouses: (branch: string) => api.get(`/services/warehouses?branch=${branch}`),
  getAllWarehouses: () => api.get('/services/available-warehouses'),
  getAvailableWarehouses: () => api.get('/services/available-warehouses'),
  getLocationsByWarehouse: (warehouse: string) => api.get(`/services/locations-by-warehouse?warehouse=${encodeURIComponent(warehouse)}`),
  completeAssignedLocation: (locationId: string, sectionId: string, data: unknown) => api.post(`/services/assigned-locations/${locationId}/${sectionId}`, data),
  reopenCounterCount: (locationId: string, sectionId: string) =>
    api.post(`/services/assigned-locations/${locationId}/${sectionId}/reopen-count`, {}),
  
  // Review and Reconciliation
  getReviewTransactions: (params: unknown) => api.get('/services/review-transactions', { params }),
  getReviewTransactionsForChecker: (locationId: string, sectionId: string) => api.get(`/services/review-transactions/?location_id=${locationId}&section_id=${sectionId}&usr_role=checker`),
  getReviewTransactionsForCounter: (locationId: string, sectionId: string) => api.get(`/services/review-transactions/?location_id=${locationId}&section_id=${sectionId}&usr_role=counter`),
  enableChecker: (locationId: string, sectionId: string) => api.post(`/services/sections/${locationId}/${sectionId}/enable-checker`, {}),
  enableCheckerSKU: (locationId: string, data: unknown) => api.post(`/services/sections/${locationId}/enable-checker-sku`, data),
  getInventoryReconciliation: (locationId: string, params: unknown) => api.get(`/services/locations/${locationId}/reconciliation`, { params }),
  checkExistingChecker: (params: unknown) => api.get('/services/check-existing-checker', { params }),
  assignChecker: (data: unknown) => api.post('/services/assign-checker', data),
  getReconciliationRecords: (locationId: string) => api.get(`/services/reconciliation-records/${locationId}`),
  getReconciliationRecord: (recordId: string) => api.get(`/services/reconciliation-records/record/${recordId}`),
  createReconciliationRecord: (data: unknown) => api.post('/services/reconciliation-records', data),
  updateReconciliationRecord: (recordId: string, data: unknown) => api.put(`/services/reconciliation-records/${recordId}`, data),
  deleteReconciliationRecord: (recordId: string) => api.delete(`/services/reconciliation-records/${recordId}`),
  getReconciliationReport: (data: unknown) => api.post('/services/reconcile/getreport', data),
  getReconciliationReportByAll: (data: unknown) => api.post('/services/reconcile/getreportbyall', data),
  getReservationReport: (data: unknown) => api.post('/services/reconcile/getreservationreport', data),
  saveReservationReport: (data: unknown) => api.post('/services/reconcile/savereservationreport', data),
  getStoredReservationReport: (data: unknown) => api.post('/services/reconcile/getstoredreservationreport', data),


  
  // Transaction update API
  updateTransaction: (transactionId: string, data: unknown) => api.put(`/services/transactions/${transactionId}`, data),
  updateCounterReviewTransaction: (transactionId: string, data: unknown) => api.put(`/services/counter-review/update-transaction/${transactionId}`, data),
  reconcileInventory: (data: unknown) => api.post('/services/reconcile', data),
  saveReconciliationWithComparison: (data: unknown) => api.post('/services/reconcile/save', data),
  checkExistingReconciliation: (params: unknown) => api.get('/services/reconcile/check-existing', { params }),
  loadReconciliationData: (recordId: string) => api.get(`/services/reconcile/load/${recordId}`),

  
  // Recheck API methods
  markItemsForRecheck: (data: unknown) => api.post('/services/recheck/mark-items', data),
  getRecheckItems: (locationId: string) => api.get(`/services/recheck/items/${locationId}`),
  getMarkedItemsForChecking: (locationId: string) => api.get(`/services/recheck/marked-items/${locationId}`),
      updateRecheckItem: (itemId: string, data: unknown) => api.put(`/services/recheck/items/${itemId}`, data),
    completeRecheckItem: (itemId: string, data: unknown) => api.post(`/services/recheck/complete/${itemId}`, data),
  removeFromRecheck: (itemId: string) => api.delete(`/services/recheck/items/${itemId}`),
  updateRecheckItems: (locationId: string, data: unknown) => api.put(`/services/recheck-items/${locationId}`, data),
  deleteRecheckItems: (locationId: string, data: unknown) => api.delete(`/services/recheck-items/${locationId}`, { data }),

  // Adjustment items (marked from reconciliation)
  markItemsForAdjustment: (data: unknown) => api.post('/services/adjustment/mark-items', data),
  getAdjustmentItems: (locationId: string) => api.get(`/services/adjustment/items/${locationId}`),
  getAdjustmentItemReservations: (locationId: string, tagNo: string) =>
    api.get(`/services/adjustment/item-reservations?location_id=${locationId}&tag_no=${encodeURIComponent(tagNo)}`),
  removeFromAdjustment: (itemId: string) => api.delete(`/services/adjustment/items/${itemId}`),
  getPreAdjustmentReport: (data: { location_id: number | string }) =>
    api.post('/services/adjustment/getpreadjustmentreport', data),
  // Checker specific API methods
  getCheckerTransactions: (params: unknown) => api.get('/services/checker/get-transactions', { params }),
  getCheckerTransactionForChecker: (params: unknown) => api.get('/services/checker/TransactionForChecker', { params }),
  getCheckerBundles: (params: unknown) => api.get('/services/checker/bundles', { params }),
  getMarkedItemsForChecker: (params: unknown) => api.get('/services/checker/marked-items', { params }),
  quickVerifyMarkedItem: (data: unknown) => api.post('/services/checker/quick-verify-marked-item', data),
  editAndVerifyMarkedItem: (data: unknown) => api.post('/services/checker/edit-verify-marked-item', data),
  unverifyMarkedItem: (data: unknown) => api.post('/services/checker/unverify-marked-item', data),
  approveMarkedItem: (data: { checker_sku_item_id: number | string }) =>
    api.post('/services/checker/approve-marked-item', data),
  approveAllMarkedItems: (data: { location_id: string | number; section_id?: string | number }) =>
    api.post('/services/checker/approve-all-marked-items', data),
  verifyTransaction: (data: unknown) => api.post('/services/checker/verify-transaction', data),
  unverifyTransaction: (data: unknown) => api.post('/services/checker/unverify-transaction', data),
  updateCheckerTransaction: (data: unknown) => api.post('/services/checker/update-transaction', data),
  updateTransactionById: (transactionId: string, data: unknown) => api.put(`/services/transactions/${transactionId}`, data),
  getTransactionIdByTagAndLocation: (tagId: string, locationId: string) => api.get(`/services/transactions/by-tag-location?tag_id=${tagId}&location_id=${locationId}`),
  updateCounterTransaction: (data: unknown) => api.post('/services/counter/update-transaction', data),
  deleteCounterTransaction: (transactionId: number | string) =>
    api.delete(`/services/counter/transactions/${transactionId}`),
  updateCheckerStatus: (locationId: string, sectionId: string) => api.post(`/services/assigned-locations/checker/${locationId}/${sectionId}`),
  addLineItem: (data: unknown) => api.post('/services/checker/add-line-item', data),
  completeCheckerVerification: (data: { location_id: string; section_id: string }) => api.post('/services/checker/complete-verification', data),
  getAssignedLocationsForChecker: (locationId: string, sectionId: string) => api.get(`/services/assigned-locations/checker/${locationId}/${sectionId}`),
  getCheckerActivityLogs: (headers?: Record<string, string>) => api.get('/services/checker-activity-logs', { headers }),
  
  // Auth
  signup: (data: unknown) => api.post('/auth/signup', data),
  
  // Get adjustment data
  getAdjustmentData: (data: { selectedItems: unknown[], branch: string, warehouse: string }) => 
    api.post('/services/adjustment-data', data),

  processAdjustmentItems: (data: {
    aprvl_id?: number;
    lgnId?: string;
    items: Array<{
      item_control_no?: string;
      system_tag_no?: string;
      variance_qty: number;
      adj_typ?: string;
    }>;
  }) => api.post('/services/process-adjustment-items', data),

  getAdjustmentHeaders: () => api.get('/services/adjustments'),
  getAdjustmentDetails: (adjId: number) => api.get(`/services/adjustments/${adjId}/details`),

  saveAdjustmentForApproval: (data: {
    location_id: number;
    adj_name: string;
    adj_id?: number;
    items: Array<{
      item_control_no?: string;
      system_tag_no?: string;
      form: string;
      grade: string;
      size: string;
      finish: string;
      ext_finish: string;
      width: number;
      length: number;
      location: string;
      mill?: string;
      heat?: string;
      quality_standards?: string;
      type?: string;
      system_qty: number;
      counted_qty: number;
      variance_qty: number;
      adj_qty: number;
      cost: number;
      amount: number;
      cost_uom?: string;
      adj_res_data?:
        | Array<{ res_ref_no: string; res_ord_no: string; res_qty: number; res_wgt: number }>
        | {
            reservations?: Array<{ res_ref_no: string; res_ord_no: string; res_qty: number; res_wgt: number }>;
            physicalCount?: { section_desc?: string; count_tag_no?: string };
          };
      adj_typ?: string;
    }>;
  }) => api.post('/services/save-adjustment-for-approval', data),

  getApprovalRecords: (requestType: 'STANDARD' | 'NEW' | 'MIXED' = 'STANDARD') =>
    api.get('/services/approval-records', { params: { request_type: requestType } }),

  getApprovalRecordDetails: (aprvlId: number) =>
    api.get(`/services/approval-records/${aprvlId}/details`),

  approveAdjustment: (data: { aprvl_id: number }) =>
    api.post('/services/approve-adjustment', data),

  rejectAdjustment: (data: { aprvl_id: number; rejection_reason?: string }) =>
    api.post('/services/reject-adjustment', data),
  
  // Stock Available
  getStockAvailable: () => api.get('/services/stock-available'),
  
  // Bulk sections creation
  createBulkSections: (data: unknown) => api.post('/services/sections/bulk', data),
  
  // Preload sections
  getPreloadSections: (warehouse: string) => api.get(`/services/preload-sections?warehouse=${warehouse}`),
};

export default api; 