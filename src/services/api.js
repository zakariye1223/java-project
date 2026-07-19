import axios from 'axios';

// U beddelay: backend-kaagu wuxuu ku socdaa Spring Boot port 8080 (http, ma aha https)
const BASE_URL = 'http://localhost:8080/api';

const api = axios.create({ baseURL: BASE_URL });

// Attach the real JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Wrap every successful response as { success, data } so the existing pages
// (which all read `res.data.data`) keep working without being rewritten.
// Auto logout on 401.
api.interceptors.response.use(
  (res) => {
    res.data = { success: true, data: res.data };
    return res;
  },
  (err) => {
    if (err.response?.status === 401) {
      localStorage.clear();
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── Flatten helpers ─────────────────────────────────────────────
// The Spring Boot backend returns nested JPA relations (e.g. menuItem.category,
// order.table, bill.order). The UI pages expect flat fields like categoryId,
// categoryName, tableId, orderId directly on the object, so we flatten here
// in one place instead of touching every page.

const flattenMenuItem = (m) => ({
  ...m,
  categoryId: m.category?.categoryId,
  categoryName: m.category?.categoryName,
});

const flattenOrder = (o) => ({
  ...o,
  tableId: o.table?.tableId,
  waiterId: o.waiter?.userId,
  waiterName: o.waiter?.fullName,
  orderDetails: (o.orderDetails || []).map((d) => ({
    ...d,
    menuItemId: d.menuItem?.menuItemId,
    itemName: d.menuItem?.itemName,
  })),
});

const flattenBill = (b) => ({
  ...b,
  orderId: b.order?.orderId,
  cashierId: b.cashier?.userId,
  cashierName: b.cashier?.fullName,
});

// ── AUTH ──────────────────────────────────────────────────────
export const login = (data) => api.post('/auth/login', data);
export const register = (data) => api.post('/auth/register', data);

// ── USERS (Admin only) ────────────────────────────────────────
export const getUsers = () => api.get('/admin/users');
export const getUserById = (id) => api.get(`/admin/users/${id}`);
export const createUser = (data) => api.post('/admin/users', data);
export const updateUser = (data) => api.put(`/admin/users/${data.userId}`, data);
export const deleteUser = (id) => api.delete(`/admin/users/${id}`);

// ── CATEGORIES ────────────────────────────────────────────────
export const getCategories = () => api.get('/categories');
export const createCategory = (data) => api.post('/categories', data);
export const updateCategory = (data) => api.put(`/categories/${data.categoryId}`, data);
export const deleteCategory = (id) => api.delete(`/categories/${id}`);

// ── IMAGE UPLOAD ────────────────────────────────────────────────
export const uploadImage = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post('/upload/image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

// ── MENU ITEMS ────────────────────────────────────────────────
export const getMenuItems = async () => {
  const res = await api.get('/menu-items');
  res.data.data = (res.data.data || []).map(flattenMenuItem);
  return res;
};
export const createMenuItem = (data) => api.post(`/menu-items?categoryId=${data.categoryId}`, data);
export const updateMenuItem = (data) =>
  api.put(`/menu-items/${data.menuItemId}?categoryId=${data.categoryId}`, data);
export const deleteMenuItem = (id) => api.delete(`/menu-items/${id}`);

// ── TABLES ────────────────────────────────────────────────────
export const getTables = () => api.get('/tables');
export const createTable = (data) => api.post('/tables', data);
export const updateTable = (data) => api.put(`/tables/${data.tableId}`, data);
export const deleteTable = (id) => api.delete(`/tables/${id}`);

// ── ORDERS ────────────────────────────────────────────────────
export const getOrders = async () => {
  const res = await api.get('/orders');
  res.data.data = (res.data.data || []).map(flattenOrder);
  return res;
};
export const getOrderById = async (id) => {
  const res = await api.get(`/orders/${id}`);
  res.data.data = flattenOrder(res.data.data);
  return res;
};
export const createOrder = (data) => api.post('/orders', data);
export const updateOrderStatus = (id, status) => api.patch(`/orders/${id}/status`, { status });
export const cancelOrder = (id) => api.patch(`/orders/${id}/status`, { status: 'Cancelled' });

// ── BILLS ─────────────────────────────────────────────────────
export const getBills = async () => {
  const res = await api.get('/bills');
  res.data.data = (res.data.data || []).map(flattenBill);
  return res;
};
export const generateBill = (data) =>
  api.post(`/bills/order/${data.orderId}`, {
    taxRate: data.taxRate,
    discountAmount: data.discountAmount,
    paymentMethod: data.paymentMethod,
  });

export default api;
