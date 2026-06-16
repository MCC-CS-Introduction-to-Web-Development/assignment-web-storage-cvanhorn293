"use client";
import { useState, useEffect } from "react";
import InfiniteList from "./InfiniteList";
import axios from "axios";
import { CardSkeleton } from "./skeletons/CardSkeleton";

interface Product {
    id: number;
    title: string;
    price: number;
    description: string;
    category: {
        id: number;
        name: string;
        slug: string;
        image: string;
        creationAt: string;
        updatedAt: string;
    };
    images: string[];
}

const API_URL = "https://api.escuelajs.co/api/v1/products";
const DELETED_PRODUCTS_KEY = "deleted_products";
const PRODUCT_ORDER_KEY = "product_order";

export default function DataDisplay() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(false);
    const [deletedProductIds, setDeletedProductIds] = useState<Set<number>>(new Set());
    const [productOrderArray, setProductOrderArray] = useState<number[]>([]);

    useEffect(() => {
        const storedDeleted = localStorage.getItem(DELETED_PRODUCTS_KEY);
        if (storedDeleted) {
            setDeletedProductIds(new Set(JSON.parse(storedDeleted)));
        }

        const storedOrder = localStorage.getItem(PRODUCT_ORDER_KEY);
        if (storedOrder) {
            setProductOrderArray(JSON.parse(storedOrder));
        }
    }, []);

    useEffect(() => {
        if (deletedProductIds.size > 0) {
            localStorage.setItem(DELETED_PRODUCTS_KEY, JSON.stringify(Array.from(deletedProductIds)));
        }
    }, [deletedProductIds]);

    useEffect(() => {
        if (productOrderArray.length > 0) {
            localStorage.setItem(PRODUCT_ORDER_KEY, JSON.stringify(productOrderArray));
        }
    }, [productOrderArray]);

    const handleRemoveProduct = (productId: number) => {
        setDeletedProductIds((prev) => new Set(prev).add(productId));
        setProductOrderArray((prev) => prev.filter((id) => id !== productId));
    };

    const handleUpdateOrder = (productId: number, newPosition: number) => {
        setProductOrderArray((prev) => {
            const visibleProducts = products.filter((p) => !deletedProductIds.has(p.id));

            let currentOrder = prev.length > 0 ? [...prev] : visibleProducts.map((p) => p.id);
            currentOrder = currentOrder.filter((id) => id !== productId);

            const insertIndex = Math.max(0, Math.min(newPosition - 1, currentOrder.length));
            currentOrder.splice(insertIndex, 0, productId);

            return currentOrder;
        });
    };

    useEffect(() => {
        const fetchProducts = async () => {
            setLoading(true);
            try {
                const response = await axios.get(`${API_URL}?offset=0&limit=200`);
                setProducts(response.data);

                const storedOrder = localStorage.getItem(PRODUCT_ORDER_KEY);
                if (!storedOrder) {
                    const initialOrder = response.data.map((p: Product) => p.id);
                    setProductOrderArray(initialOrder);
                }
            } catch (error) {
                console.error("Error fetching products:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchProducts();
    }, []);

    if (loading && products.length === 0) {
        return (
            <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
                <div className="max-w-7xl mx-auto px-4 py-12">
                    <div className="mb-10">
                        <div className="h-10 bg-slate-200 dark:bg-slate-700 rounded w-64 mb-2 animate-pulse"></div>
                        <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded w-48 animate-pulse"></div>
                    </div>
                    <CardSkeleton />
                </div>
            </div>
        );
    }

    const visibleProducts = products.filter((product) => !deletedProductIds.has(product.id));

    const sortedProducts = [...visibleProducts].sort((a, b) => {
        const indexA = productOrderArray.indexOf(a.id);
        const indexB = productOrderArray.indexOf(b.id);

        if (indexA !== -1 && indexB !== -1) {
            return indexA - indexB;
        }

        if (indexA !== -1) return -1;
        if (indexB !== -1) return 1;
        return 0;
    });

    return <InfiniteList products={sortedProducts} loading={loading} onRemoveProduct={handleRemoveProduct} onUpdateOrder={handleUpdateOrder} />;
}
