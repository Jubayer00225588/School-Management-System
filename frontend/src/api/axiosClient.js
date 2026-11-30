import axios from 'axios';

const axiosClient = axios.create({
  baseURL: 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// প্রতি রিকোয়েস্টের সাথে স্বয়ংক্রিয়ভাবে JWT Token যুক্ত করার ইন্টারসেপ্টর
axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// টোকেন এক্সপায়ার বা ইনভ্যালিড হলে অটো লগআউট হ্যান্ডলার
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // টোকেন না থাকলে সোজা লগইনে রিডাইরেক্ট
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

export default axiosClient;