
"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "../utils/supabase/client";
import Link from "next/link";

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
  },
  {
    name: "Electronics",
    image:
      "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=600&q=85",
  },
  {
    name: "Fashion",
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600&q=85",
  },
  {
    name: "Home",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=600&q=85",
  },
  {
    name: "Beauty",
    image:
      "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=600&q=85",
  },
  {
    name: "Agriculture",
    image:
      "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=600&q=85",
  },
];

function ProductImage({
  image,
  name,
}: {
  image: string;
  name: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!image || failed) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-stone-100">
        <span className="text-6xl">📦</span>
        <span className="mt-3 text-xs text-stone-500">
          Image coming soon
        </span>
      </div>
    );
  }

  return (
    <img
      src={image}
      alt={name}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-full w-full object-contain transition duration-500 group-hover:scale-105"
    />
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
      const { data, error } = await supabase
        .from("products")
        .select(
          "id, name, category, price, marketplace, affiliate_url, image_url, image_urls, description, is_active"
        )
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (cancelled) return;

      if (error) {
        setError("Unable to load products. Please refresh the page.");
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
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query);

      const matchesCategory =
        category === "All" || product.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [products, search, category]);

  const featuredProducts = products.slice(0, 4);

  function selectCategory(name: string) {
    setCategory(name);
    setSearch("");
    setNotice("");

    document.getElementById("products")?.scrollIntoView({
      behavior: "smooth",
    });
  }

  function viewDeal(url: string | null) {
    if (!url?.trim()) {
      setNotice(
        "This product's affiliate link is coming soon. Please check back later!"
      );
      return;
    }

    setNotice("");

    window.open(url, "_blank", "noopener,noreferrer");
  }

  function renderProduct(product: Product, featured = false) {
    const image =
      product.image_url?.trim() ||
      product.image_urls?.[0] ||
      "";

    return (
      <article
        key={product.id}
        className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
      >
        <Link
          href={`/products/${product.id}`}
          className="relative block h-56 overflow-hidden bg-stone-100"
        >
          <ProductImage
            key={image}
            image={image}
            name={product.name}
          />

          <span className="absolute left-3 top-3 rounded-full bg-[#171717] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#e3bc64]">
            {featured ? "Featured" : "Discover"}
          </span>
        </Link>

        <div className="flex flex-1 flex-col p-5">
          <p className="text-xs font-bold uppercase tracking-widest text-[#a87d27]">
            {product.category}
          </p>

          <Link
            href={`/products/${product.id}`}
            className="mt-2 text-lg font-bold leading-6 hover:text-[#a87d27]"
          >
            {product.name}
          </Link>

          <p className="mt-3 line-clamp-2 text-sm leading-6 text-stone-500">
            {product.description ||
              "Discover this product on ShopVeracity."}
          </p>

          <div className="mt-auto pt-5">
            <div className="border-t border-stone-100 pt-4">
              <p className="text-xs text-stone-500">
                Available from
              </p>

              <p className="mt-1 text-sm font-semibold">
                {product.marketplace || "Online Store"}
              </p>

              <p className="mt-3 text-2xl font-black text-[#a87d27]">
                GH₵{(Number(product.price) || 0).toFixed(2)}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <Link
                href={`/products/${product.id}`}
                className="rounded-xl border border-[#c59a3b] px-2 py-3 text-center text-xs font-bold transition hover:bg-[#c59a3b]/10"
              >
                View Details
              </Link>

              <button
                type="button"
                onClick={() => viewDeal(product.affiliate_url)}
                className="rounded-xl bg-[#171717] px-2 py-3 text-xs font-bold text-white transition hover:bg-[#a87d27]"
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
    <main className="min-h-screen bg-[#faf9f6] text-[#171717]">
      {/* Announcement bar */}

      <div className="bg-[#171717] px-4 py-3 text-center text-xs font-semibold tracking-wide text-[#e3bc64]">
        DISCOVER GREAT PRODUCTS WITH SHOPVERACITY
      </div>

      {/* Navigation */}

      <header className="sticky top-0 z-50 border-b border-stone-200 bg-white/95 shadow-sm backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4">

          {/* Logo */}

          <a
            href="#home"
            onClick={() => setMobileMenuOpen(false)}
            className="text-2xl font-black tracking-tight"
          >
            Shop<span className="text-[#c59a3b]">Veracity</span>
          </a>

          {/* Desktop Navigation */}

          <nav className="hidden items-center gap-8 text-sm font-semibold md:flex">
            <a href="#home" className="hover:text-[#a87d27]">
              Home
            </a>

            <a href="#categories" className="hover:text-[#a87d27]">
              Categories
            </a>

            <a href="#featured" className="hover:text-[#a87d27]">
              Featured
            </a>

            <a href="#products" className="hover:text-[#a87d27]">
              Products
            </a>

            <a href="#about" className="hover:text-[#a87d27]">
              About
            </a>
          </nav>

          {/* Desktop Explore Button */}

          <a
            href="#products"
            className="hidden rounded-xl bg-[#c59a3b] px-6 py-3 text-sm font-bold text-black transition hover:bg-[#e3bc64] md:inline-block"
          >
            Explore Deals →
          </a>

          {/* Mobile Menu Button */}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-stone-200 text-2xl font-bold transition hover:bg-stone-100 md:hidden"
          >
            {mobileMenuOpen ? "✕" : "☰"}
          </button>

        </div>

        {/* Mobile Navigation Menu */}

        {mobileMenuOpen && (
          <div
            id="mobile-navigation"
            className="border-t border-stone-200 bg-white px-5 py-5 shadow-lg md:hidden"
          >
            <nav className="flex flex-col gap-2 text-sm font-semibold">

              <a
                href="#home"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-4 py-3 transition hover:bg-stone-100"
              >
                Home
              </a>

              <a
                href="#categories"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-4 py-3 transition hover:bg-stone-100"
              >
                Categories
              </a>

              <a
                href="#featured"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-4 py-3 transition hover:bg-stone-100"
              >
                Featured
              </a>

              <a
                href="#products"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-4 py-3 transition hover:bg-stone-100"
              >
                Products
              </a>

              <a
                href="#about"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-4 py-3 transition hover:bg-stone-100"
              >
                About
              </a>

              <a
                href="#products"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-2 rounded-xl bg-[#c59a3b] px-4 py-4 text-center font-bold text-black transition hover:bg-[#e3bc64]"
              >
                Explore Deals →
              </a>

            </nav>
          </div>
        )}
      </header>

      {/* Hero section */}

      <section
        id="home"
        className="relative scroll-mt-24 overflow-hidden bg-[#171717] text-white"
      >
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#c59a3b]/20 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 md:grid-cols-2 md:py-24">
          <div>
            <div className="inline-flex rounded-full border border-[#c59a3b]/40 bg-[#c59a3b]/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-[#e3bc64]">
              ✦ Your shopping destination
            </div>

            <h1 className="mt-6 text-4xl font-black leading-tight sm:text-5xl lg:text-6xl">
              Discover More.
              <span className="block text-[#d6ae55]">
                Shop Better.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-8 text-stone-300">
              Discover exciting products from online marketplaces.
              Explore electronics, fashion, beauty, home and
              agriculture products in one place.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <a
                href="#products"
                className="rounded-xl bg-[#c59a3b] px-7 py-4 font-bold text-black transition hover:bg-[#e3bc64]"
              >
                Explore Products →
              </a>

              <a
                href="#categories"
                className="rounded-xl border border-white/30 px-7 py-4 font-bold transition hover:bg-white/10"
              >
                Shop Categories
              </a>
            </div>

            <div className="mt-10 flex flex-wrap gap-8">
              <div>
                <p className="text-2xl font-black text-[#d6ae55]">
                  {products.length}
                </p>
                <p className="text-xs text-stone-400">
                  Products
                </p>
              </div>

              <div>
                <p className="text-2xl font-black text-[#d6ae55]">
                  5
                </p>
                <p className="text-xs text-stone-400">
                  Categories
                </p>
              </div>

              <div>
                <p className="text-2xl font-black text-[#d6ae55]">
                  GH₵
                </p>
                <p className="text-xs text-stone-400">
                  Cedi Pricing
                </p>
              </div>
            </div>
          </div>

          {/* Hero product preview */}

          <div className="rounded-[2rem] border border-[#c59a3b]/30 bg-gradient-to-br from-[#303030] to-[#101010] p-6 shadow-2xl sm:p-8">
            {products.length > 0 ? (
              <>
                <div className="mb-5 flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#d6ae55]">
                    Featured Discovery
                  </p>

                  <span className="rounded-full bg-[#c59a3b]/20 px-3 py-1 text-xs text-[#e3bc64]">
                    ShopVeracity
                  </span>
                </div>

                <Link
                  href={`/products/${products[0].id}`}
                  className="group block h-56 overflow-hidden rounded-2xl bg-white"
                >
                  <ProductImage
                    image={
                      products[0].image_url ||
                      products[0].image_urls?.[0] ||
                      ""
                    }
                    name={products[0].name}
                  />
                </Link>

                <h2 className="mt-5 text-2xl font-black">
                  {products[0].name}
                </h2>

                <p className="mt-2 text-xl font-bold text-[#d6ae55]">
                  GH₵{(Number(products[0].price) || 0).toFixed(2)}
                </p>

                <Link
                  href={`/products/${products[0].id}`}
                  className="mt-5 inline-block rounded-xl bg-[#c59a3b] px-6 py-3 text-sm font-bold text-black"
                >
                  View Product →
                </Link>
              </>
            ) : (
              <div className="py-12 text-center">
                <div className="text-7xl">🛍️</div>

                <h2 className="mt-6 text-3xl font-black">
                  Discover. Compare. Shop.
                </h2>

                <p className="mt-3 text-sm text-stone-400">
                  Your product discovery destination.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Shop by category */}

      <section
        id="categories"
        className="mx-auto max-w-7xl scroll-mt-24 px-5 py-16"
      >
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#a87d27]">
          Explore
        </p>

        <h2 className="mt-3 text-3xl font-black">
          Shop by Category
        </h2>

        <p className="mt-2 text-sm text-stone-500">
          Find products in your favourite categories.
        </p>

        <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((item) => (
            <button
              key={item.name}
              type="button"
              onClick={() => selectCategory(item.name)}
              className="group overflow-hidden rounded-2xl border border-stone-200 bg-white text-left shadow-sm transition duration-300 hover:-translate-y-2 hover:border-[#c59a3b] hover:shadow-xl"
            >
              <div className="h-32 overflow-hidden sm:h-36">
                <img
                  src={item.image}
                  alt={`${item.name === "All" ? "All products" : item.name} category`}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                />
              </div>

              <div className="p-3 text-center">
                <span className="text-sm font-bold transition group-hover:text-[#a87d27]">
                  {item.name === "All" ? "All Products" : item.name}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Featured products */}

      {!loading && !error && featuredProducts.length > 0 && (
        <section
          id="featured"
          className="scroll-mt-24 border-y border-stone-200 bg-white"
        >
          <div className="mx-auto max-w-7xl px-5 py-16">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#a87d27]">
              Handpicked discoveries
            </p>

            <h2 className="mt-3 text-3xl font-black">
              Featured Products
            </h2>

            <p className="mt-2 text-sm text-stone-500">
              Explore our latest featured product selections.
            </p>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featuredProducts.map((product) =>
                renderProduct(product, true)
              )}
            </div>
          </div>
        </section>
      )}

      {/* All products */}

      <section
        id="products"
        className="mx-auto max-w-7xl scroll-mt-24 px-5 py-16"
      >
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#a87d27]">
          Product marketplace
        </p>

        <h2 className="mt-3 text-3xl font-black sm:text-4xl">
          Explore All Products
        </h2>

        <p className="mt-3 text-sm text-stone-500">
          Search, compare and discover products from online sellers.
        </p>

        {/* Search */}

        <div className="mt-8">
          <input
            type="search"
            placeholder="Search products or categories..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-white px-5 py-4 text-sm outline-none focus:border-[#c59a3b] focus:ring-2 focus:ring-[#c59a3b]/20"
          />
        </div>

        {/* Category filters */}

        <div className="mt-5 flex flex-wrap gap-2">
          {categories.map((item) => (
            <button
              key={item.name}
              type="button"
              onClick={() => setCategory(item.name)}
              className={`rounded-lg px-4 py-3 text-xs font-bold transition ${
                category === item.name
                  ? "bg-[#171717] text-white"
                  : "border border-stone-200 bg-white hover:border-[#c59a3b]"
              }`}
            >
              {item.name}
            </button>
          ))}
        </div>

        {/* Product count */}

        {!loading && !error && (
          <p className="mt-6 text-sm text-stone-500">
            Showing {filteredProducts.length} products
          </p>
        )}

        {/* Affiliate notice */}

        {notice && (
          <div
            role="status"
            className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
          >
            <p>{notice}</p>

            <button
              type="button"
              onClick={() => setNotice("")}
              aria-label="Dismiss notice"
            >
              ✕
            </button>
          </div>
        )}

        {/* Loading */}

        {loading && (
          <div className="mt-8 rounded-2xl bg-white p-12 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-stone-200 border-t-[#c59a3b]" />

            <p className="mt-4 text-sm text-stone-500">
              Loading products...
            </p>
          </div>
        )}

        {/* Error */}

        {!loading && error && (
          <div className="mt-8 rounded-xl bg-red-50 p-5 text-red-700">
            {error}
          </div>
        )}

        {/* Product grid */}

        {!loading && !error && (
          <>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) =>
                renderProduct(product)
              )}
            </div>

            {filteredProducts.length === 0 && (
              <div className="mt-8 rounded-2xl bg-white p-12 text-center">
                <div className="text-5xl">🔎</div>

                <h3 className="mt-4 text-xl font-bold">
                  No products found
                </h3>

                <p className="mt-2 text-sm text-stone-500">
                  Try another search or category.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setCategory("All");
                  }}
                  className="mt-5 rounded-xl bg-[#171717] px-6 py-3 text-sm font-bold text-white"
                >
                  Clear Filters
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* About ShopVeracity */}

      <section
        id="about"
        className="scroll-mt-24 bg-[#171717] px-5 py-20 text-white"
      >
        <div className="mx-auto max-w-7xl">

          <div className="mx-auto mb-14 max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#d6ae55]">
              Our Story
            </p>

            <h2 className="mt-4 text-3xl font-black sm:text-5xl">
              Welcome to{" "}
              <span className="text-[#d6ae55]">
                ShopVeracity
              </span>
            </h2>

            <p className="mt-6 text-base leading-8 text-stone-300">
              ShopVeracity makes discovering products easier.
              We help shoppers explore products across different
              categories and find opportunities to shop from
              online marketplaces. Our goal is to make product
              discovery simple, convenient and enjoyable.
            </p>
          </div>

          {/* How ShopVeracity Works */}

          <div className="mb-10 text-center">
            <h3 className="text-2xl font-black sm:text-3xl">
              How ShopVeracity Works
            </h3>

            <p className="mt-3 text-sm text-stone-400">
              Three simple steps to discover products.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">

            <div className="rounded-2xl border border-white/10 bg-white/5 p-8 transition hover:-translate-y-1 hover:border-[#c59a3b]">
              <div className="mb-5 text-4xl">🔎</div>

              <h3 className="text-xl font-bold text-[#d6ae55]">
                01. Discover Products
              </h3>

              <p className="mt-4 text-sm leading-7 text-stone-300">
                Explore electronics, fashion, home, beauty,
                agriculture and other interesting products
                from different online marketplaces.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-8 transition hover:-translate-y-1 hover:border-[#c59a3b]">
              <div className="mb-5 text-4xl">📋</div>

              <h3 className="text-xl font-bold text-[#d6ae55]">
                02. Explore Details
              </h3>

              <p className="mt-4 text-sm leading-7 text-stone-300">
                View product descriptions, images, prices and
                marketplace information before deciding
                which products interest you.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-8 transition hover:-translate-y-1 hover:border-[#c59a3b]">
              <div className="mb-5 text-4xl">🛒</div>

              <h3 className="text-xl font-bold text-[#d6ae55]">
                03. Visit the Seller
              </h3>

              <p className="mt-4 text-sm leading-7 text-stone-300">
                Click View Deal to visit the seller's website,
                where you can review the offer and complete
                your purchase directly with the seller.
              </p>
            </div>

          </div>

          {/* Our Mission */}

          <div className="mx-auto mt-16 max-w-4xl rounded-3xl border border-[#c59a3b]/30 bg-gradient-to-br from-[#242424] to-[#111111] p-8 text-center sm:p-12">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#d6ae55]">
              Our Mission
            </p>

            <h3 className="mt-4 text-2xl font-black sm:text-3xl">
              Making Product Discovery Better
            </h3>

            <p className="mt-5 text-sm leading-8 text-stone-300 sm:text-base">
              We believe finding interesting products should
              be easier. ShopVeracity brings product discoveries
              together in one convenient place, helping shoppers
              explore their options and connect with online sellers.
            </p>
          </div>

          {/* Affiliate Disclosure */}

          <div className="mx-auto mt-14 max-w-3xl border-t border-white/10 pt-10 text-center">
            <h3 className="text-2xl font-bold">
              Affiliate Disclosure
            </h3>

            <p className="mt-5 text-sm leading-8 text-stone-400">
              ShopVeracity participates in affiliate marketing.
              We may earn a commission when you purchase qualifying
              products through certain affiliate links on our
              website. This helps support our platform and allows
              us to continue discovering products for our visitors.
              Product purchases, payments, delivery and returns
              are handled by the respective sellers.
            </p>

            <a
              href="#products"
              className="mt-8 inline-block rounded-xl bg-[#c59a3b] px-8 py-4 text-sm font-bold text-black transition hover:bg-[#e3bc64]"
            >
              Start Exploring →
            </a>
          </div>

        </div>
      </section>

      {/* Footer */}

      <footer className="bg-[#171717] px-5 py-12 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-3">

          <div>
            <h2 className="text-2xl font-black">
              Shop<span className="text-[#d6ae55]">Veracity</span>
            </h2>

            <p className="mt-4 text-sm leading-7 text-stone-400">
              Discover more. Shop better.
              Your destination for product discoveries.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-[#d6ae55]">
              Quick Links
            </h3>

            <div className="mt-4 flex flex-col gap-3 text-sm text-stone-400">
              <a href="#home" className="hover:text-white">
                Home
              </a>

              <a href="#categories" className="hover:text-white">
                Categories
              </a>

              <a href="#products" className="hover:text-white">
                Products
              </a>

              <a href="#about" className="hover:text-white">
                About Us
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-bold text-[#d6ae55]">
              Affiliate Disclosure
            </h3>

            <p className="mt-4 text-xs leading-7 text-stone-400">
              ShopVeracity may earn a commission from
              qualifying purchases through affiliate links.
              Purchases, payments, delivery and returns are
              handled by the respective sellers.
            </p>
          </div>

        </div>

        <div className="mx-auto mt-10 max-w-7xl border-t border-white/10 pt-6 text-center text-xs text-stone-500">
          © 2026 ShopVeracity. All rights reserved.
        </div>
      </footer>
    </main>
  );
}
