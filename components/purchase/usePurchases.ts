import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

interface Purchase {
    id: number;
    supplier_id: number;
    created_at: string;
    subtotal: number;
    discount: number;
    total: number;
    due: number;
    payment_status: "paid" | "due";
    supplier?: {
        id: number;
        name: string;
        phone: string;
    };
    purchase_products?: Array<{
        id: number;
        quantity: number;
        unit_price: number;
        total: number;
        product?: {
            name: string;
            buying_unit: string;
        };
    }>;
}

interface Supplier {
    id: number;
    name: string;
    phone: string;
    email: string;
    address: string;
    category: string;
    dues: number;
}

interface UsePurchasesReturn {
    purchases: Purchase[];
    suppliers: Supplier[];
    loading: boolean;
    selectedSupplier: string;
    setSelectedSupplier: (supplierId: string) => void;
    fetchPurchases: () => Promise<void>;
    refetchPurchases: () => Promise<void>;
    deletePurchase: (purchaseId: number) => Promise<void>;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
const API_ROOT_URL = API_BASE_URL?.replace("/api", "");

export function usePurchases(authToken: string | null, authLoading: boolean): UsePurchasesReturn {
    const router = useRouter();
    const [purchases, setPurchases] = useState<Purchase[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedSupplier, setSelectedSupplier] = useState<string>("");

    const handleAuthError = useCallback(() => {
        toast.error("Session expired. Please login again.");
        localStorage.removeItem("authToken");
        localStorage.removeItem("authUser");
        router.push("/auth");
    }, [router]);

    const fetchPurchases = useCallback(async () => {
        if (!authToken) {
            if (!authLoading) toast.error("Authentication required. Please login again.");
            return;
        }

        try {
            setLoading(true);
            await axios.get(`${API_ROOT_URL}/sanctum/csrf-cookie`, { withCredentials: true });

            const response = await axios.get(`${API_BASE_URL}/purchase`, {
                headers: { Authorization: `Bearer ${authToken}`, Accept: "application/json" },
                withCredentials: true,
            });

            if (response.data.status) {
                setPurchases(response.data.data || []);
            } else {
                toast.error(response.data.message || "Failed to fetch purchases");
            }
        } catch (err: unknown) {
            const error = err as { response?: { status?: number; data?: { message?: string } } };
            console.error("Error fetching purchases:", err);

            if (error.response?.status === 401) {
                handleAuthError();
                return;
            }
            toast.error(error.response?.data?.message || "Failed to load purchases. Please try again.");
        } finally {
            setLoading(false);
        }
    }, [authToken, authLoading, handleAuthError]);

    const fetchSuppliers = useCallback(async () => {
        if (!authToken) return;

        try {
            const response = await axios.get(`${API_BASE_URL}/supplier`, {
                headers: { Authorization: `Bearer ${authToken}`, Accept: "application/json" },
                withCredentials: true,
            });

            if (response.data.status) {
                setSuppliers(response.data.data || []);
            }
        } catch (err) {
            console.error("Error fetching suppliers:", err);
        }
    }, [authToken]);

    const deletePurchase = useCallback(async (purchaseId: number) => {
        if (!confirm("Are you sure you want to delete this purchase?")) return;

        if (!authToken) {
            if (!authLoading) toast.error("Authentication required. Please login again.");
            return;
        }

        try {
            await axios.get(`${API_ROOT_URL}/sanctum/csrf-cookie`, { withCredentials: true });

            const response = await axios.delete(`${API_BASE_URL}/purchase/${purchaseId}`, {
                headers: { Authorization: `Bearer ${authToken}`, Accept: "application/json" },
                withCredentials: true,
            });

            if (response.data.status) {
                toast.success(response.data.message || "Purchase deleted successfully");
                await fetchPurchases();
            } else {
                toast.error(response.data.message || "Failed to delete purchase");
            }
        } catch (err: unknown) {
            const error = err as { response?: { status?: number; data?: { message?: string } } };
            console.error("Error deleting purchase:", err);

            if (error.response?.status === 401) {
                handleAuthError();
                return;
            }
            toast.error(error.response?.data?.message || "Failed to delete purchase. Please try again.");
        }
    }, [authToken, authLoading, handleAuthError, fetchPurchases]);

    useEffect(() => {
        if (authToken && !authLoading) {
            fetchPurchases();
            fetchSuppliers();
        }
    }, [authToken, authLoading, fetchPurchases, fetchSuppliers]);

    // Refetch both purchases and suppliers
    const refetchAll = useCallback(async () => {
        await Promise.all([fetchPurchases(), fetchSuppliers()]);
    }, [fetchPurchases, fetchSuppliers]);

    return {
        purchases,
        suppliers,
        loading,
        selectedSupplier,
        setSelectedSupplier,
        fetchPurchases,
        refetchPurchases: refetchAll,
        deletePurchase,
    };
}
