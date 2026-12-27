import { useState, useEffect, useCallback, useRef } from "react";
import axios, { AxiosError, CancelTokenSource } from "axios";
import Cookies from "js-cookie";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { 
  Product, 
  ProductFormData, 
  Supplier, 
  formDataToPayload,
  ApiResponse,
  PaginatedData
} from "./types";

// Constants
const DEBOUNCE_DELAY = 300;
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
const API_ROOT_URL = API_BASE_URL?.replace("/api", "");

interface UseProductsReturn {
  products: Product[];
  allCategories: string[];
  suppliers: Supplier[];
  loading: boolean;
  pagination: {
    currentPage: number;
    lastPage: number;
    total: number;
    perPage: number;
  };
  setCurrentPage: (page: number) => void;
  fetchProducts: () => Promise<void>;
  deleteProduct: (productId: number) => Promise<void>;
  saveProduct: (
    formData: ProductFormData,
    editingProduct: Product | null
  ) => Promise<boolean>;
}

/**
 * Custom hook for managing products
 * Handles CRUD operations with proper error handling, request cancellation, and security
 */
export function useProducts(
  authToken: string | null,
  authLoading: boolean,
  searchTerm: string,
  selectedCategory: string
): UseProductsReturn {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [allCategories, setAllCategories] = useState<string[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    lastPage: 1,
    total: 0,
    perPage: 15,
  });
  
  // Refs for cleanup and request cancellation
  const cancelTokenRef = useRef<CancelTokenSource | null>(null);
  const isMountedRef = useRef(true);

  /**
   * Handle authentication errors - redirect to login
   */
  const handleAuthError = useCallback(() => {
    toast.error("Session expired. Please login again.");
    Cookies.remove("authToken");
    localStorage.removeItem("authUser");
    router.push("/auth");
  }, [router]);

  /**
   * Safely update state only if component is mounted
   */
  const safeSetState = useCallback(<T,>(setter: React.Dispatch<React.SetStateAction<T>>, value: React.SetStateAction<T>) => {
    if (isMountedRef.current) {
      setter(value);
    }
  }, []);

  /**
   * Get CSRF cookie for Laravel Sanctum
   */
  const getCsrfCookie = useCallback(async () => {
    try {
      await axios.get(`${API_ROOT_URL}/sanctum/csrf-cookie`, {
        withCredentials: true,
      });
    } catch (error) {
      console.warn("CSRF cookie fetch failed:", error);
    }
  }, []);

  /**
   * Create axios config with auth headers
   */
  const getAxiosConfig = useCallback((cancelToken?: CancelTokenSource) => ({
    headers: {
      Authorization: `Bearer ${authToken}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    withCredentials: true,
    ...(cancelToken && { cancelToken: cancelToken.token }),
  }), [authToken]);

  /**
   * Handle API errors consistently
   */
  const handleApiError = useCallback((err: unknown, defaultMessage: string) => {
    if (axios.isCancel(err)) {
      return; // Request was cancelled, don't show error
    }

    const error = err as AxiosError<{ message?: string; errors?: Record<string, string[]> }>;
    
    if (error.response?.status === 401) {
      handleAuthError();
      return;
    }

    const errorMessage = error.response?.data?.message || defaultMessage;
    
    // Handle validation errors
    if (error.response?.data?.errors) {
      const validationErrors = Object.values(error.response.data.errors).flat();
      toast.error(validationErrors.join(", "));
      return;
    }

    toast.error(errorMessage);
  }, [handleAuthError]);

  /**
   * Fetch products from API with search and category filters
   */
  const fetchProducts = useCallback(async () => {
    if (!authToken) {
      if (!authLoading) {
        toast.error("Authentication required. Please login again.");
      }
      return;
    }

    // Cancel any pending request
    if (cancelTokenRef.current) {
      cancelTokenRef.current.cancel("New request initiated");
    }

    // Create new cancel token
    cancelTokenRef.current = axios.CancelToken.source();

    try {
      safeSetState(setLoading, true as boolean);

      await getCsrfCookie();

      // Build query params
      const params = new URLSearchParams();
      if (searchTerm.trim()) params.append("search", searchTerm.trim());
      if (selectedCategory) params.append("category", selectedCategory);
      params.append("page", currentPage.toString());

      const url = `${API_BASE_URL}/products?${params.toString()}`;

      const response = await axios.get<ApiResponse<PaginatedData<Product>>>(
        url,
        getAxiosConfig(cancelTokenRef.current)
      );

      if (response.data.status) {
        const paginatedData = response.data.data;
        safeSetState(setProducts, paginatedData.data || []);
        safeSetState(setPagination, {
          currentPage: paginatedData.current_page,
          lastPage: paginatedData.last_page,
          total: paginatedData.total,
          perPage: paginatedData.per_page,
        });
      } else {
        toast.error(response.data.message || "Failed to fetch products");
      }
    } catch (err) {
      handleApiError(err, "Failed to load products. Please try again.");
    } finally {
      safeSetState(setLoading, false as boolean);
    }
  }, [authToken, authLoading, searchTerm, selectedCategory, currentPage, getCsrfCookie, getAxiosConfig, handleApiError, safeSetState]);

  /**
   * Fetch all categories (unfiltered) for the dropdown
   */
  const fetchAllCategories = useCallback(async () => {
    if (!authToken) return;

    try {
      const response = await axios.get<ApiResponse<PaginatedData<Product>>>(
        `${API_BASE_URL}/products`,
        getAxiosConfig()
      );

      if (response.data.status) {
        const products = response.data.data.data || [];
        const categories = [...new Set(products.map(p => p.category))].filter(Boolean).sort();
        safeSetState(setAllCategories, categories);
      }
    } catch (err) {
      console.error("Error fetching categories:", err);
    }
  }, [authToken, getAxiosConfig, safeSetState]);

  /**
   * Fetch suppliers for brand selection dropdown
   */
  const fetchSuppliers = useCallback(async () => {
    if (!authToken) return;

    try {
      const response = await axios.get<Supplier[]>(
        `${API_BASE_URL}/accounts/suppliers`,
        getAxiosConfig()
      );

      safeSetState(setSuppliers, response.data || []);
    } catch (err) {
      console.error("Error fetching suppliers:", err);
      // Don't show error toast for suppliers - non-critical
    }
  }, [authToken, getAxiosConfig, safeSetState]);

  /**
   * Delete a product by ID
   */
  const deleteProduct = useCallback(async (productId: number) => {
    // Confirm before delete
    const confirmed = window.confirm(
      "Are you sure you want to delete this product? This action cannot be undone."
    );
    
    if (!confirmed) return;

    if (!authToken) {
      if (!authLoading) {
        toast.error("Authentication required. Please login again.");
      }
      return;
    }

    try {
      await getCsrfCookie();

      const response = await axios.delete<ApiResponse<null>>(
        `${API_BASE_URL}/products/${productId}`,
        getAxiosConfig()
      );

      if (response.data.status) {
        toast.success(response.data.message || "Product deleted successfully");
        // Optimistically remove from state
        safeSetState(setProducts, prev => prev.filter(p => p.id !== productId));
      } else {
        toast.error(response.data.message || "Failed to delete product");
      }
    } catch (err) {
      handleApiError(err, "Failed to delete product. Please try again.");
    }
  }, [authToken, authLoading, getCsrfCookie, getAxiosConfig, handleApiError, safeSetState]);

  /**
   * Save (create or update) a product
   */
  const saveProduct = useCallback(async (
    formData: ProductFormData,
    editingProduct: Product | null
  ): Promise<boolean> => {
    if (!authToken) {
      if (!authLoading) {
        toast.error("Authentication required. Please login again.");
      }
      return false;
    }

    try {
      await getCsrfCookie();

      // Convert form data to proper API payload
      const payload = formDataToPayload(formData);

      const url = editingProduct
        ? `${API_BASE_URL}/products/${editingProduct.id}`
        : `${API_BASE_URL}/products`;

      const response = await axios<ApiResponse<Product>>({
        method: editingProduct ? "put" : "post",
        url,
        data: payload,
        ...getAxiosConfig(),
      });

      if (response.data.status) {
        toast.success(response.data.message || "Product saved successfully");
        
        // Update state optimistically
        if (editingProduct) {
          safeSetState(setProducts, prev => 
            prev.map(p => p.id === editingProduct.id ? response.data.data : p)
          );
        } else {
          // Refetch to get the new product in the list
          await fetchProducts();
        }
        
        return true;
      } else {
        toast.error(response.data.message || "Failed to save product");
        return false;
      }
    } catch (err) {
      handleApiError(err, "Failed to save product. Please try again.");
      return false;
    }
  }, [authToken, authLoading, getCsrfCookie, getAxiosConfig, handleApiError, safeSetState, fetchProducts]);

  // Debounced search effect - reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory]);

  // Fetch products when page or filters change
  useEffect(() => {
    const timer = setTimeout(() => {
      if (authToken) {
        fetchProducts();
      }
    }, DEBOUNCE_DELAY);

    return () => clearTimeout(timer);
  }, [searchTerm, selectedCategory, currentPage, authToken, fetchProducts]);

  // Initial data fetch
  useEffect(() => {
    if (authToken && !authLoading) {
      fetchSuppliers();
      fetchAllCategories();
    }
  }, [authToken, authLoading]); // Only run on auth state change

  // Cleanup on unmount
  useEffect(() => {
    isMountedRef.current = true;
    
    return () => {
      isMountedRef.current = false;
      if (cancelTokenRef.current) {
        cancelTokenRef.current.cancel("Component unmounted");
      }
    };
  }, []);

  return {
    products,
    allCategories,
    suppliers,
    loading,
    pagination,
    setCurrentPage,
    fetchProducts,
    deleteProduct,
    saveProduct,
  };
}
