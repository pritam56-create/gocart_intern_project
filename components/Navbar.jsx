'use client'
import { LogOut, Package, Search, ShoppingCart, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import LoginModal from "./LoginModal";
import toast from "react-hot-toast";

const Navbar = () => {

    const router = useRouter();

    const [search, setSearch] = useState('')
    const [showLoginModal, setShowLoginModal] = useState(false)
    const [user, setUser] = useState(null)
    const cartCount = useSelector(state => state.cart.total)

    useEffect(() => {
        const loadUser = async () => {
            try {
                const res = await fetch('/api/auth/me')
                if (res.ok) {
                    const data = await res.json()
                    if (data?.user) {
                        setUser(data.user)
                        return
                    }
                }
            } catch {
                // ignore
            }
            try {
                const saved = localStorage.getItem('gocart_user')
                if (saved) setUser(JSON.parse(saved))
            } catch {
                // ignore
            }
        }
        loadUser()
    }, [])

    const handleLogout = async () => {
        try {
            await fetch('/api/auth/logout', { method: 'POST' })
        } catch {
            // ignore
        }
        try {
            localStorage.removeItem('gocart_user')
        } catch {
            // ignore
        }
        setUser(null)
        toast.success('Logged out successfully')
    }

    const handleSearch = (e) => {
        e.preventDefault()
        router.push(`/shop?search=${search}`)
    }

    return (
        <nav className="relative bg-white">
            <div className="mx-6">
                <div className="flex items-center justify-between max-w-7xl mx-auto py-4  transition-all">

                    <Link href="/" className="relative text-4xl font-semibold text-slate-700">
                        <span className="text-green-600">go</span>cart<span className="text-green-600 text-5xl leading-0">.</span>
                        <p className="absolute text-xs font-semibold -top-1 -right-8 px-3 p-0.5 rounded-full flex items-center gap-2 text-white bg-green-500">
                            plus
                        </p>
                    </Link>

                    {/* Desktop Menu */}
                    <div className="hidden sm:flex items-center gap-4 lg:gap-8 text-slate-600">
                        <Link href="/" className="hover:text-slate-900 transition">Home</Link>
                        <Link href="/shop" className="hover:text-slate-900 transition">Shop</Link>
                        <Link href="/about" className="hover:text-slate-900 transition">About</Link>
                        <Link href="/contact" className="hover:text-slate-900 transition">Contact</Link>
                        <Link href="/fde" className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-[#072654] border border-blue-200 hover:bg-blue-100 transition">FDE Console</Link>

                        <form onSubmit={handleSearch} className="hidden xl:flex items-center w-xs text-sm gap-2 bg-slate-100 px-4 py-3 rounded-full">
                            <Search size={18} className="text-slate-600" />
                            <input className="w-full bg-transparent outline-none placeholder-slate-600" type="text" placeholder="Search products" value={search} onChange={(e) => setSearch(e.target.value)} required />
                        </form>

                        <Link href="/cart" className="relative flex items-center gap-2 text-slate-600 hover:text-slate-900 transition">
                            <ShoppingCart size={18} />
                            Cart
                            <span className="absolute -top-1 left-3 text-[8px] text-white bg-slate-600 size-3.5 rounded-full flex items-center justify-center">{cartCount}</span>
                        </Link>

                        {user ? (
                            <div className="flex items-center gap-3">
                                <Link href="/orders" className="flex items-center gap-1.5 text-sm text-slate-700 hover:text-indigo-600 transition" title="My Orders">
                                    <Package size={17} />
                                    <span className="hidden md:inline">Orders</span>
                                </Link>
                                <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-full text-xs font-medium text-slate-700">
                                    <User size={14} className="text-indigo-600" />
                                    <span>{user.name}</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="p-2 text-slate-500 hover:text-red-600 transition"
                                    title="Logout"
                                    aria-label="Logout"
                                >
                                    <LogOut size={16} />
                                </button>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setShowLoginModal(true)}
                                className="px-8 py-2 bg-indigo-500 hover:bg-indigo-600 transition text-white rounded-full"
                            >
                                Login
                            </button>
                        )}

                    </div>

                    {/* Mobile User Button  */}
                    <div className="sm:hidden flex items-center gap-3">
                        <Link href="/fde" className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-[#072654] border border-blue-200">FDE</Link>
                        <Link href="/cart" className="relative flex items-center text-slate-600">
                            <ShoppingCart size={18} />
                            <span className="absolute -top-1.5 -right-2 text-[9px] text-white bg-slate-600 size-4 rounded-full flex items-center justify-center">{cartCount}</span>
                        </Link>
                        {user ? (
                            <button
                                type="button"
                                onClick={handleLogout}
                                className="px-5 py-1.5 bg-slate-200 hover:bg-slate-300 text-xs transition text-slate-800 rounded-full"
                            >
                                Logout ({user.name.split(' ')[0]})
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setShowLoginModal(true)}
                                className="px-7 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-sm transition text-white rounded-full"
                            >
                                Login
                            </button>
                        )}
                    </div>
                </div>
            </div>
            <hr className="border-gray-300" />
            <LoginModal
                isOpen={showLoginModal}
                onClose={() => setShowLoginModal(false)}
                onLoginSuccess={(loggedInUser) => setUser(loggedInUser)}
            />
        </nav>
    )
}

export default Navbar