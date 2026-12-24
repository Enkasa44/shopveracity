
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "../utils/supabase/client";

type Product = {
  id: number;
  name: string;
  category: string;
  price: number | string;
  marketplace: string | null;
  affiliate_url: string | null;
  image_url: string | null;
  image_urls: string[] | null;
  description: string | null;
  is_active: boolean;
};

const categories = [
  {
    name: "All",
    image:
      "https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=600&q=85",
    description: "Explore everything",
  },
  {
    name: "Electronics",
    image:
      "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=600&q=85",
    description: "Smart technology",
  },
  {
    name: "Fashion",
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600&q=85",
    description: "Style and fashion",
  },
  {
    name: "Home",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=600&q=85",
    description: "Make home better",
  },
  {
    name: "Beauty",
    image:
      "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=600&q=85",
    description: "Beauty essentials",
  },
  {
    name: "Agriculture",
    image:
      "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=600&q=85",
    description: "Farming essentials",
  },
];

const fallbackImages: Record<string, string> = {
  Electronics:
    "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=800&q=85",
  Fashion:
    "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&q=85",
  Home:
    "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=800&q=85",
  Beauty:
    "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=800&q=85",
  Agriculture:
    "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&q=85",
};

function formatPrice(price: number | string) {
  const amount = Number(price);

  if (Number.isNaN(amount)) {
    return `GH₵${price}`;
  }

  return `GH₵${amount.toLocaleString("en-GH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function ProductImage({
  product,
  className = "",
}: {
  product: Product;
  className?: string;
}) {
  const [imageError, setImageError] = useState(false);

  const image =
    product.image_urls?.find((url) => url && url.trim() !== "") ||
    product.image_url ||
    fallbackImages[product.category] ||
    "https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=800&q=85";

  useEffect(() => {
    setImageError(false);
  }, [image]);

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-stone-100 ${className}`}
    >
      {!imageError ? (
        <img
          src={image}
          alt={product.name}
          loading="lazy"
          onError={() => setImageError(true)}
          className="h-full w-full object-contain transition duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center text-stone-400">
          <span className="text-4xl">📦</span>
          <span className="mt-2 text-xs">Image unavailable</span>
        </div>
      )}
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-8 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-700">
        {eyebrow}
      </p>

      <h2 className="mt-2 text-2xl font-black text-stone-900 sm:text-3xl">
        {title}
      </h2>

      {description && (
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-stone-600 sm:text-base">
          {description}
        </p>
      )}
    </div>
  );
}

export default function Home() {
  const [supabase] = useState(() => createClient());

  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      setLoading(true);
      setError("");

      const { data, error: fetchError } = await supabase
        .from("products")
        .select(
          "id, name, category, price, marketplace, affiliate_url, image_url, image_urls, description, is_active"
        )
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (cancelled) return;

      if (fetchError) {
        console.error("Product loading error:", fetchError);
        setError(
          "We couldn't load products right now. Please refresh the page."
        );
        setProducts([]);
      } else {
        setProducts((data || []) as Product[]);
      }

      setLoading(false);
    }

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, [supabase]);

  const filteredProducts = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesCategory =
        category === "All" ||
        product.category?.toLowerCase() === category.toLowerCase();

      const matchesSearch =
        !searchTerm ||
        product.name?.toLowerCase().includes(searchTerm) ||
        product.category?.toLowerCase().includes(searchTerm) ||
        product.description?.toLowerCase().includes(searchTerm) ||
        product.marketplace?.toLowerCase().includes(searchTerm);

      return matchesCategory && matchesSearch;
    });
  }, [products, search, category]);

  const featuredProducts = products.slice(0, 4);

  function selectCategory(selectedCategory: string) {
    setCategory(selectedCategory);
    setSearch("");
    setNotice("");
    setMobileMenuOpen(false);

    document.getElementById("products")?.scrollIntoView({
      behavior: "smooth",
    });
  }

  function viewDeal(url: string | null) {
    setNotice("");

    if (!url || !url.trim()) {
      setNotice(
        "This product's affiliate link is coming soon. Please check back later!"
      );
      return;
    }

    try {
      const parsedUrl = new URL(url);

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        setNotice(
          "This product link is not valid yet. Please check back later."
        );
        return;
      }

      window.open(parsedUrl.href, "_blank", "noopener,noreferrer");
    } catch {
      setNotice(
        "This product link is not valid yet. Please check back later."
      );
    }
  }

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  function renderProduct(product: Product, featured = false) {
    return (
      <article
        key={product.id}
        className="group flex h-full flex-col overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg sm:rounded-2xl"
      >
        <Link
          href={`/products/${product.id}`}
          className="relative block"
          aria-label={`View details for ${product.name}`}
        >
          <ProductImage product={product} className="h-36 sm:h-56" />

          <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-amber-800 shadow-sm sm:left-3 sm:top-3 sm:text-[10px]">
            {featured ? "Featured" : product.category}
          </span>
        </Link>

        <div className="flex flex-1 flex-col p-3 sm:p-5">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-stone-500 sm:text-xs">
            {product.category}
          </p>

          <Link href={`/products/${product.id}`}>
            <h3 className="mt-1 line-clamp-2 min-h-10 text-sm font-bold leading-5 text-stone-900 transition hover:text-amber-700 sm:min-h-0 sm:text-lg sm:leading-6">
              {product.name}
            </h3>
          </Link>

          <p className="mt-2 line-clamp-2 min-h-8 text-[11px] leading-4 text-stone-500 sm:min-h-10 sm:text-sm sm:leading-5">
            {product.description ||
              "Discover more about this product."}
          </p>

          <div className="mt-auto pt-3">
            <p className="text-[10px] text-stone-500 sm:text-xs">
              Available from
            </p>

            <p className="truncate text-xs font-semibold text-stone-700 sm:text-sm">
              {product.marketplace || "Multiple Stores"}
            </p>

            <p className="mt-2 text-base font-black text-amber-800 sm:text-2xl">
              {formatPrice(product.price)}
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link
                href={`/products/${product.id}`}
                className="flex min-h-10 items-center justify-center rounded-lg border border-stone-300 px-2 py-2 text-center text-[10px] font-bold text-stone-800 transition hover:border-amber-700 hover:text-amber-800 sm:text-xs"
              >
                Details
              </Link>

              <button
                type="button"
                onClick={() => viewDeal(product.affiliate_url)}
                className="min-h-10 rounded-lg bg-stone-900 px-2 py-2 text-[10px] font-bold text-white transition hover:bg-amber-700 sm:text-xs"
              >
                View Deal →
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <main className="min-h-screen bg-[#faf9f6] text-stone-900">
      {/* Announcement bar */}
      <div className="bg-stone-950 px-3 py-2 text-center text-[10px] font-semibold tracking-wide text-white sm:text-xs">
        DISCOVER GREAT PRODUCTS WITH SHOPVERACITY
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-2"
            onClick={closeMobileMenu}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-stone-950 text-lg font-black text-amber-400 sm:h-10 sm:w-10">
              S
            </span>

            <span className="text-xl font-black tracking-tight text-stone-950 sm:text-2xl">
              Shop<span className="text-amber-700">Veracity</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 md:flex">
            <a href="#home" className="text-sm font-semibold text-stone-700 hover:text-amber-700">
              Home
            </a>
            <a href="#categories" className="text-sm font-semibold text-stone-700 hover:text-amber-700">
              Categories
            </a>
            <a href="#featured" className="text-sm font-semibold text-stone-700 hover:text-amber-700">
              Featured
            </a>
            <a href="#products" className="text-sm font-semibold text-stone-700 hover:text-amber-700">
              Products
            </a>
            <a href="#about" className="text-sm font-semibold text-stone-700 hover:text-amber-700">
              About
            </a>
          </nav>

          <div className="hidden md:block">
            <a
              href="#products"
              className="rounded-lg bg-stone-950 px-5 py-3 text-xs font-bold text-white transition hover:bg-amber-700"
            >
              Explore Deals →
            </a>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-stone-200 text-2xl text-stone-900 md:hidden"
          >
            {mobileMenuOpen ? "×" : "☰"}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav className="border-t border-stone-200 bg-white px-4 py-4 shadow-lg md:hidden">
            <div className="flex flex-col gap-1">
              {[
                ["Home", "#home"],
                ["Categories", "#categories"],
                ["Featured", "#featured"],
                ["Products", "#products"],
                ["About", "#about"],
              ].map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  onClick={closeMobileMenu}
                  className="rounded-lg px-4 py-3 text-sm font-semibold text-stone-800 transition hover:bg-stone-100"
                >
                  {label}
                </a>
              ))}

              <a
                href="#products"
                onClick={closeMobileMenu}
                className="mt-2 rounded-lg bg-stone-950 px-4 py-3 text-center text-sm font-bold text-white"
              >
                Explore Deals →
              </a>
            </div>
          </nav>
        )}
      </header>

      {/* Hero */}
      <section
        id="home"
        className="relative overflow-hidden bg-stone-950 text-white"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(180,130,40,0.25),transparent_35%)]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 lg:px-8 lg:py-28">
          <div>
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.3em] text-amber-400 sm:text-sm">
              Welcome to ShopVeracity
            </p>

            <h1 className="max-w-2xl text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Discover More.
              <span className="block text-amber-400">
                Shop Better.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-stone-300 sm:text-base sm:leading-8">
              Discover exciting products, explore different categories
              and find great deals from online stores, all in one place.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                href="#products"
                className="flex min-h-12 items-center justify-center rounded-lg bg-amber-500 px-7 py-3 text-sm font-black text-stone-950 transition hover:bg-amber-400"
              >
                Explore Products →
              </a>

              <a
                href="#categories"
                className="flex min-h-12 items-center justify-center rounded-lg border border-white/30 px-7 py-3 text-sm font-bold text-white transition hover:bg-white/10"
              >
                Browse Categories
              </a>
            </div>

            <div className="mt-10 flex flex-wrap gap-8 border-t border-white/15 pt-6">
              <div>
                <p className="text-2xl font-black text-amber-400">
                  {products.length}+
                </p>
                <p className="mt-1 text-xs text-stone-400">
                  Products listed
                </p>
              </div>

              <div>
                <p className="text-2xl font-black text-amber-400">6</p>
                <p className="mt-1 text-xs text-stone-400">
                  Categories
                </p>
              </div>

              <div>
                <p className="text-2xl font-black text-amber-400">
                  GH₵
                </p>
                <p className="mt-1 text-xs text-stone-400">
                  Local pricing
                </p>
              </div>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute -inset-4 rounded-3xl bg-amber-500/10 blur-2xl" />

            <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/10 p-3 shadow-2xl backdrop-blur sm:p-4">
              <div className="overflow-hidden rounded-xl">
                <img
                  src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1000&q=90"
                  alt="Shopping and product discovery"
                  className="h-64 w-full object-cover sm:h-80"
                />
              </div>

              <div className="flex items-center justify-between gap-3 p-3 sm:p-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
                    Discover something new
                  </p>
                  <p className="mt-1 text-lg font-black text-white sm:text-xl">
                    Your next great find.
                  </p>
                </div>

                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-500 text-xl font-black text-stone-950">
                  S
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="border-b border-stone-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-5 py-7 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-lg">
              🔎
            </span>
            <div>
              <p className="text-sm font-bold">Discover</p>
              <p className="text-xs text-stone-500">
                Explore products across categories
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-lg">
              ⚖️
            </span>
            <div>
              <p className="text-sm font-bold">Compare</p>
              <p className="text-xs text-stone-500">
                Review products before choosing
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-lg">
              🛍️
            </span>
            <div>
              <p className="text-sm font-bold">Shop</p>
              <p className="text-xs text-stone-500">
                Visit the seller to make your purchase
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="scroll-mt-24 py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Explore our collections"
            title="Shop by Category"
            description="Find products from the categories that interest you."
          />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-6">
            {categories.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => selectCategory(item.name)}
                className="group overflow-hidden rounded-xl border border-stone-200 bg-white text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg sm:rounded-2xl"
              >
                <div className="h-24 overflow-hidden sm:h-36">
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                  />
                </div>

                <div className="p-3 sm:p-4">
                  <p className="text-sm font-bold text-stone-900 sm:text-base">
                    {item.name}
                  </p>
                  <p className="mt-1 text-[10px] text-stone-500 sm:text-xs">
                    {item.description}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Featured products */}
      <section id="featured" className="scroll-mt-24 bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Handpicked discoveries"
            title="Featured Products"
            description="Take a look at some of the products available on ShopVeracity."
          />

          {loading ? (
            <p className="py-8 text-center text-sm text-stone-500">
              Loading featured products...
            </p>
          ) : featuredProducts.length === 0 ? (
            <p className="py-8 text-center text-sm text-stone-500">
              Featured products will appear here soon.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:gap-6 lg:grid-cols-4">
              {featuredProducts.map((product) =>
                renderProduct(product, true)
              )}
            </div>
          )}
        </div>
      </section>

      {/* All products */}
      <section id="products" className="scroll-mt-24 py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Find your next favourite"
            title="Explore Our Products"
            description="Search and browse products from our growing collection."
          />

          <div className="mx-auto max-w-2xl">
            <label htmlFor="product-search" className="sr-only">
              Search products
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-stone-300 bg-white px-4 py-3 shadow-sm focus-within:border-amber-600">
              <span className="text-lg text-stone-400">⌕</span>

              <input
                id="product-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search products, categories or stores..."
                className="w-full bg-transparent text-sm text-stone-900 outline-none placeholder:text-stone-400"
              />
            </div>
          </div>

          {/* Category filters */}
          <div className="mt-6 flex gap-2 overflow-x-auto pb-3">
            {categories.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => {
                  setCategory(item.name);
                  setNotice("");
                }}
                aria-pressed={category === item.name}
                className={`shrink-0 rounded-lg px-4 py-3 text-xs font-bold transition ${
                  category === item.name
                    ? "bg-stone-950 text-amber-400"
                    : "border border-stone-300 bg-white text-stone-700 hover:border-amber-600"
                }`}
              >
                {item.name}
              </button>
            ))}
          </div>

          {notice && (
            <div
              role="status"
              className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
            >
              {notice}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <div className="mb-5 mt-7 flex items-center justify-between gap-3">
            <p className="text-sm font-bold text-stone-800">
              {category === "All" ? "All Products" : category}
            </p>

            <p className="text-xs text-stone-500">
              {loading
                ? "Loading..."
                : `${filteredProducts.length} product${
                    filteredProducts.length === 1 ? "" : "s"
                  } found`}
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-80 animate-pulse rounded-2xl bg-stone-200"
                />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-5 py-14 text-center">
              <p className="text-3xl">🔍</p>
              <h3 className="mt-4 text-lg font-bold text-stone-900">
                No products found
              </h3>
              <p className="mt-2 text-sm text-stone-500">
                Try another search or choose a different category.
              </p>

              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategory("All");
                }}
                className="mt-5 rounded-lg bg-stone-950 px-5 py-3 text-xs font-bold text-white hover:bg-amber-700"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) =>
                renderProduct(product)
              )}
            </div>
          )}
        </div>
      </section>

      {/* About */}
      <section
        id="about"
        className="scroll-mt-24 bg-stone-950 py-16 text-white sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-amber-400">
              About ShopVeracity
            </p>

            <h2 className="mt-3 text-3xl font-black sm:text-4xl">
              Discover more.
              <span className="text-amber-400"> Shop better.</span>
            </h2>

            <p className="mt-5 text-sm leading-7 text-stone-300 sm:text-base sm:leading-8">
              ShopVeracity helps shoppers discover products from online
              marketplaces in one convenient place. Our goal is to make
              exploring products easier by bringing different categories
              and shopping opportunities together.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <span className="text-3xl">🔎</span>
              <h3 className="mt-4 text-lg font-bold">1. Discover</h3>
              <p className="mt-2 text-sm leading-6 text-stone-400">
                Browse products across electronics, fashion, home, beauty,
                agriculture and more.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <span className="text-3xl">📋</span>
              <h3 className="mt-4 text-lg font-bold">2. Explore</h3>
              <p className="mt-2 text-sm leading-6 text-stone-400">
                Review product information and explore the available
                shopping options.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <span className="text-3xl">🛍️</span>
              <h3 className="mt-4 text-lg font-bold">3. Shop</h3>
              <p className="mt-2 text-sm leading-6 text-stone-400">
                Follow the product deal link to the seller's website
                to complete your purchase.
              </p>
            </div>
          </div>

          <div className="mt-10 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6">
            <h3 className="text-lg font-bold text-amber-400">
              Our Mission
            </h3>

            <p className="mt-3 text-sm leading-7 text-stone-300">
              We want to make product discovery simple, convenient and
              accessible. ShopVeracity is growing, and we aim to keep
              improving the shopping discovery experience for our visitors.
            </p>
          </div>
        </div>
      </section>

      {/* Affiliate disclosure */}
      <section className="border-b border-stone-200 bg-amber-50 px-5 py-8">
        <div className="mx-auto max-w-5xl">
          <h3 className="text-sm font-black text-stone-900">
            Affiliate Disclosure
          </h3>

          <p className="mt-2 text-xs leading-6 text-stone-600 sm:text-sm">
            ShopVeracity participates in affiliate marketing. Some links
            on this website may be affiliate links. This means we may earn
            a commission if you make a qualifying purchase through those
            links, at no additional cost to you. Products are sold by
            their respective sellers, and purchases are completed on
            the seller's website.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-stone-950 px-5 py-12 text-white sm:px-6">
        <div className="mx-auto grid max-w-7xl gap-10 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Link href="/" className="text-2xl font-black">
              Shop<span className="text-amber-400">Veracity</span>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-7 text-stone-400">
              Discover great products, explore your options and find
              your next favourite deal.
            </p>

            <p className="mt-4 text-xs font-semibold text-amber-400">
              Discover more. Shop better.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-amber-400">
              Quick Links
            </h3>

            <div className="mt-4 flex flex-col gap-3 text-sm text-stone-400">
              <a href="#home" className="hover:text-white">Home</a>
              <a href="#categories" className="hover:text-white">Categories</a>
              <a href="#featured" className="hover:text-white">Featured Products</a>
              <a href="#products" className="hover:text-white">All Products</a>
              <a href="#about" className="hover:text-white">About Us</a>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-amber-400">
              Shopping Information
            </h3>

            <p className="mt-4 text-sm leading-7 text-stone-400">
              ShopVeracity helps you discover products. When you select
              a deal, you may be redirected to an external seller's
              website. The seller handles the purchase, payment,
              delivery and returns.
            </p>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-7xl border-t border-white/10 pt-6 text-center">
          <p className="text-xs text-stone-500">
            © {new Date().getFullYear()} ShopVeracity. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
