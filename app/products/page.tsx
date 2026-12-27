"use client";

import React, { useState } from "react";
import { Toaster } from "react-hot-toast";
import LayoutWrapper from "@/components/LayoutWrapper";
import { useAuthContext } from "@/context/AuthProvider";
import ProductFilters from "@/components/products/ProductFilters";
import ProductGrid from "@/components/products/ProductGrid";
import ProductModal from "@/components/products/ProductModal";
import { useProducts } from "@/components/products/useProducts";
import { Product, ProductFormData } from "@/components/products/types";

export default function ProductsPage() {
    const { authToken, isLoading: authLoading, user } = useAuthContext();

    const [searchTerm, setSearchTerm] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("");
    const [showModal, setShowModal] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [saving, setSaving] = useState(false);

    const [formData, setFormData] = useState<ProductFormData>({
        name: "",
        category: "",
        brand: "",
        buying_unit: "",
        buying_price: "",
        selling_unit: "",
        selling_price: "",
        selling_unit_per_buying_unit: "",
        image_url: "",
        description: "",
    });

    const {
        products,
        allCategories,
        suppliers,
        loading,
        pagination,
        setCurrentPage,
        deleteProduct,
        saveProduct,
    } = useProducts(authToken, authLoading, searchTerm, selectedCategory);

    const resetForm = () => {
        setFormData({
            name: "",
            category: "",
            brand: "",
            buying_unit: "",
            buying_price: "",
            selling_unit: "",
            selling_price: "",
            selling_unit_per_buying_unit: "",
            image_url: "",
            description: "",
        });
    };

    const handleAddProduct = () => {
        setEditingProduct(null);
        resetForm();
        setShowModal(true);
    };

    const handleEditProduct = (product: Product) => {
        setEditingProduct(product);
        setFormData({
            name: product.name,
            category: product.category,
            brand: product.brand,
            buying_unit: product.buying_unit || "",
            buying_price: product.buying_price.toString(),
            selling_unit: product.selling_unit || "",
            selling_price: product.selling_price.toString(),
            selling_unit_per_buying_unit:
                product.selling_unit_per_buying_unit?.toString() || "",
            image_url: product.image_url || "",
            description: product.description || "",
        });
        setShowModal(true);
    };

    const handleSaveProduct = async () => {
        setSaving(true);
        const success = await saveProduct(formData, editingProduct);
        setSaving(false);

        if (success) {
            setShowModal(false);
            setEditingProduct(null);
            resetForm();
        }
    };

    const handleInputChange = (field: string, value: string) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    if (loading || authLoading) {
        return (
            <LayoutWrapper>
                <div className="flex items-center justify-center min-h-96">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
                </div>
            </LayoutWrapper>
        );
    }

    {
        if (user && ["Owner", "Manager"].includes(user.role))
            return (
                <LayoutWrapper>
                    <Toaster position="top-right" />
                    <div className="space-y-6">
                        <h1 className="text-2xl font-bold text-slate-800">
                            Product Catalog
                        </h1>

                        <ProductFilters
                            searchTerm={searchTerm}
                            selectedCategory={selectedCategory}
                            categories={allCategories}
                            onSearchChange={setSearchTerm}
                            onCategoryChange={setSelectedCategory}
                            onAddProduct={handleAddProduct}
                        />

                        <ProductGrid
                            products={products}
                            onEdit={handleEditProduct}
                            onDelete={deleteProduct}
                            onAddProduct={handleAddProduct}
                            searchTerm={searchTerm}
                            selectedCategory={selectedCategory}
                            pagination={pagination}
                            onPageChange={setCurrentPage}
                        />

                        <ProductModal
                            show={showModal}
                            editingProduct={editingProduct}
                            formData={formData}
                            suppliers={suppliers}
                            saving={saving}
                            onClose={() => setShowModal(false)}
                            onSave={handleSaveProduct}
                            onInputChange={handleInputChange}
                        />
                    </div>
                </LayoutWrapper>
            );
    }
}
