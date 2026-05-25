import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

// Attach JWT token to every request
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

// Handle 401 globally
api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api

// ---- Auth ----
export const authApi = {
  login:   (email: string, password: string) => api.post('/auth/login', { email, password }),
  profile: ()                                 => api.get('/auth/profile'),
}

// ---- Users ----
export const usersApi = {
  getAll:  ()            => api.get('/users'),
  getOne:  (id: number)  => api.get(`/users/${id}`),
  create:  (data: any)   => api.post('/users', data),
  update:  (id: number, data: any) => api.put(`/users/${id}`, data),
  remove:  (id: number)  => api.delete(`/users/${id}`),
}

// ---- Categories ----
export const categoriesApi = {
  getAll:  ()            => api.get('/categories'),
  getOne:  (id: number)  => api.get(`/categories/${id}`),
  create:  (data: any)   => api.post('/categories', data),
  update:  (id: number, data: any) => api.put(`/categories/${id}`, data),
  remove:  (id: number)  => api.delete(`/categories/${id}`),
}

// ---- Suppliers ----
export const suppliersApi = {
  getAll:  ()            => api.get('/suppliers'),
  getOne:  (id: number)  => api.get(`/suppliers/${id}`),
  create:  (data: any)   => api.post('/suppliers', data),
  update:  (id: number, data: any) => api.put(`/suppliers/${id}`, data),
  remove:  (id: number)  => api.delete(`/suppliers/${id}`),
}

// ---- Products ----
export const productsApi = {
  getAll:      (params?: any)    => api.get('/products', { params }),
  getOne:      (id: number)      => api.get(`/products/${id}`),
  getLowStock: ()                => api.get('/products/low-stock'),
  getStockVal: ()                => api.get('/products/stock-value'),
  create:      (data: any)       => api.post('/products', data),
  update:      (id: number, data: any) => api.put(`/products/${id}`, data),
  updateStock: (id: number, qty: number) => api.put(`/products/${id}/stock`, { qty }),
  remove:      (id: number)      => api.delete(`/products/${id}`),
}

// ---- Customers ----
export const customersApi = {
  getAll:  (search?: string) => api.get('/customers', { params: { search } }),
  getOne:  (id: number)      => api.get(`/customers/${id}`),
  getTop:  ()                => api.get('/customers/top'),
  create:  (data: any)       => api.post('/customers', data),
  update:  (id: number, data: any) => api.put(`/customers/${id}`, data),
  remove:  (id: number)      => api.delete(`/customers/${id}`),
}

// ---- Orders ----
export const ordersApi = {
  getAll:        (params?: any)  => api.get('/orders', { params }),
  getOne:        (id: number)    => api.get(`/orders/${id}`),
  getStats:      ()              => api.get('/orders/stats'),
  create:        (data: any)     => api.post('/orders', data),
  updateStatus:  (id: number, status: string) => api.put(`/orders/${id}/status`, { status }),
  remove:        (id: number)    => api.delete(`/orders/${id}`),
}

// ---- Reports ----
export const reportsApi = {
  dashboard:         ()               => api.get('/reports/dashboard'),
  ordersByPeriod:    (from: string, to: string) => api.get('/reports/orders-by-period', { params: { from, to } }),
  ordersByCustomer:  ()               => api.get('/reports/orders-by-customer'),
  bestSelling:       ()               => api.get('/reports/best-selling'),
  lowStock:          ()               => api.get('/reports/low-stock'),
  stockValue:        ()               => api.get('/reports/stock-value'),
  exchangeRates:     (base?: string)  => api.get('/reports/exchange-rates', { params: { base } }),
}
