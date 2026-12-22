'use client'
import PageTitle from "@/components/PageTitle"
import { useEffect, useState } from "react";
import OrderItem from "@/components/OrderItem";
import { orderDummyData } from "@/assets/assets";

export default function Orders() {

    const [orders, setOrders] = useState([]);

    useEffect(() => {
        const loadOrders = async () => {
            let localOrders = [];
            try {
                localOrders = JSON.parse(localStorage.getItem('gocart_orders') || '[]');
            } catch {
                localOrders = [];
            }

            try {
                const user = JSON.parse(localStorage.getItem('gocart_user') || 'null');
                const query = user?.id ? `?userId=${encodeURIComponent(user.id)}` : '';
                const res = await fetch(`/api/orders${query}`);
                const data = await res.json();
                if (res.ok && Array.isArray(data?.orders) && data.orders.length > 0) {
                    setOrders(data.orders);
                    return;
                }
            } catch {
                // fallback to local + dummy orders when MySQL is not connected yet
            }

            setOrders([...localOrders, ...orderDummyData]);
        };

        loadOrders();
    }, []);

    return (
        <div className="min-h-[70vh] mx-6">
            {orders.length > 0 ? (
                (
                    <div className="my-20 max-w-7xl mx-auto">
                        <PageTitle heading="My Orders" text={`Showing total ${orders.length} orders`} linkText={'Go to home'} />

                        <table className="w-full max-w-5xl text-slate-500 table-auto border-separate border-spacing-y-12 border-spacing-x-4">
                            <thead>
                                <tr className="max-sm:text-sm text-slate-600 max-md:hidden">
                                    <th className="text-left">Product</th>
                                    <th className="text-center">Total Price</th>
                                    <th className="text-left">Address</th>
                                    <th className="text-left">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.map((order) => (
                                    <OrderItem order={order} key={order.id} />
                                ))}
                            </tbody>
                        </table>
                    </div>
                )
            ) : (
                <div className="min-h-[80vh] mx-6 flex items-center justify-center text-slate-400">
                    <h1 className="text-2xl sm:text-4xl font-semibold">You have no orders</h1>
                </div>
            )}
        </div>
    )
}
