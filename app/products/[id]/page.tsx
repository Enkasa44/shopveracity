"use client";

import { useEffect, useState, Suspense } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "../../../utils/supabase/client";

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

function ProductDetailsContent() {
  const params = useParams();
  const id = params.id as string;

  const [supabase] = useState(() => createClient());

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [error, setError] = useState("");
  const [shareMessage, setShareMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadProduct() {
      setLoading(true);
      setError("");
      setProduct(null);
      setRelated([]);
      setSelectedImage(0);
      setFailedImages([]);
      setZoomOpen(false);
      setShareMessage("");

      const productId = Number(id);

      if (!Number.isInteger(productId) || productId <= 0) {
        setError("Invalid product address.");
        setLoading(false);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("products")
        .select(
          "id, name, category, price, marketplace, affiliate_url, image_url, image_urls, description, is_active"
        )
        .eq("id", productId)
        .eq("is_active", true)
        .single();

      if (cancelled) return;

      if (fetchError || !data) {
        setError("Product not found or no longer available.");
        setLoading(false);
        return;
      }

      const currentProduct = data as Product;

      setProduct(currentProduct);
      setLoading(false);

      const { data: relatedData } = await supabase
        .from("products")
        .select(
          "id, name, category, price, marketplace, affiliate_url, image_url, image_urls, description, is_active"
        )
        .eq("category", currentProduct.category)
        .eq("is_active", true)
        .neq("id", productId)
        .limit(4);

      if (!cancelled) {
        setRelated((relatedData as Product[]) || []);
      }
    }

    loadProduct();

    return () => {
      cancelled = true;
    };
  }, [id, supabase]);

  const images = Array.from(
    new Set(
      [
        ...(Array.isArray(product?.image_urls)
          ? product.image_urls
          : []),
        product?.image_url,
      ]
        .filter(
          (url): url is string =>
            typeof url === "string" && url.trim() !== ""
        )
        .map((url) => url.trim())
    )
  );

  function nextImage() {
    if (images.length < 2) return;

    setSelectedImage(
      (current) => (current + 1) % images.length
    );
  }

  function previousImage() {
    if (images.length < 2) return;

    setSelectedImage(
      (current) => (current - 1 + images.length) % images.length
    );
  }

  function handleImageError(url: string) {
    setFailedImages((previous) =>
      previous.includes(url) ? previous : [...previous, url]
    );
  }

  function viewDeal() {
    if (!product?.affiliate_url?.trim()) {
      setError("This product's affiliate link is coming soon.");
      return;
    }

    setError("");

    window.open(
      product.affiliate_url.trim(),
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function shareProduct() {
    try {
      if (navigator.share && product) {
        await navigator.share({
          title: product.name,
          text: `Discover ${product.name} on ShopVeracity`,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(
          window.location.href
        );

        setShareMessage("Product link copied!");
      }
    } catch {
      setShareMessage(
        "You can copy the product link from your browser."
      );
    }
  }

  useEffect(() => {
    if (!zoomOpen) return;

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setZoomOpen(false);
      }

      if (event.key === "ArrowRight" && images.length > 1) {
        setSelectedImage(
          (current) => (current + 1) % images.length
        );
      }

      if (event.key === "ArrowLeft" && images.length > 1) {
        setSelectedImage(
          (current) =>
            (current - 1 + images.length) % images.length
        );
      }
    }

    window.addEventListener("keydown", handleKey);

    return () => {
      window.removeEventListener("keydown", handleKey);
    };
  }, [zoomOpen, images.length]);

  return (
    <main className="min-h-screen bg-[#faf9f6] text-[#171717]">

      {/* TOP BAR */}

      <div className="bg-[#171717] px-4 py-2 text-center text-xs text-white">
        DISCOVER GREAT PRODUCTS WITH SHOPVERACITY
      </div>

      {/* HEADER */}

      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">

          <Link
            href="/"
            className="text-2xl font-black"
          >
            Shop
            <span className="text-[#c59a3b]">
              Veracity
            </span>
          </Link>

          <Link
            href="/#products"
            className="text-sm font-bold text-stone-600 hover:text-[#b58a2c]"
          >
            ← Back to Products
          </Link>

        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-10">

        {/* LOADING */}

        {loading && (
          <div className="rounded-2xl bg-white p-16 text-center">

            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-stone-200 border-t-[#c59a3b]" />

            <p className="mt-5 text-stone-500">
              Loading product details...
            </p>

          </div>
        )}

        {/* PRODUCT NOT FOUND */}

        {!loading && !product && (
          <div className="rounded-2xl bg-white p-12 text-center">

            <h1 className="text-2xl font-bold">
              Product not found
            </h1>

            <p className="mt-3 text-stone-500">
              {error}
            </p>

            <Link
              href="/#products"
              className="mt-6 inline-block rounded-xl bg-black px-6 py-3 text-white"
            >
              Browse Products
            </Link>

          </div>
        )}

        {/* PRODUCT DETAILS */}

        {!loading && product && (
          <>
            {/* BREADCRUMB */}

            <div className="mb-7 text-sm text-stone-500">

              <Link href="/">
                Home
              </Link>

              <span className="mx-2">/</span>

              <Link href="/#products">
                Products
              </Link>

              <span className="mx-2">/</span>

              <span className="font-semibold text-black">
                {product.name}
              </span>

            </div>

            {/* PRODUCT SECTION */}

            <section className="grid gap-10 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm md:grid-cols-2 md:p-10">

              {/* IMAGE GALLERY */}

              <div className="flex flex-col gap-4">

                <div className="relative flex min-h-[320px] items-center justify-center overflow-hidden rounded-2xl bg-stone-100">

                  {images[selectedImage] &&
                  !failedImages.includes(images[selectedImage]) ? (
                    <button
                      type="button"
                      onClick={() => setZoomOpen(true)}
                      className="w-full cursor-zoom-in"
                      aria-label="Enlarge product image"
                    >
                      <img
                        src={images[selectedImage]}
                        alt={product.name}
                        onError={() =>
                          handleImageError(images[selectedImage])
                        }
                        className="h-[350px] w-full object-contain md:h-[450px]"
                      />
                    </button>
                  ) : (
                    <div className="text-center">

                      <div className="text-7xl">
                        📦
                      </div>

                      <p className="mt-3 text-stone-500">
                        Image unavailable
                      </p>

                    </div>
                  )}

                  {/* IMAGE NAVIGATION */}

                  {images.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={previousImage}
                        aria-label="Previous image"
                        className="absolute left-3 rounded-full bg-white px-4 py-3 font-bold shadow hover:bg-[#c59a3b]"
                      >
                        ‹
                      </button>

                      <button
                        type="button"
                        onClick={nextImage}
                        aria-label="Next image"
                        className="absolute right-3 rounded-full bg-white px-4 py-3 font-bold shadow hover:bg-[#c59a3b]"
                      >
                        ›
                      </button>

                      <div className="absolute bottom-4 right-4 rounded-full bg-black/70 px-4 py-1 text-xs text-white">
                        {selectedImage + 1} / {images.length}
                      </div>
                    </>
                  )}

                </div>

                {/* THUMBNAILS */}

                {images.length > 1 && (
                  <div className="flex flex-wrap gap-3">

                    {images.map((image, index) => (
                      <button
                        key={image}
                        type="button"
                        onClick={() => setSelectedImage(index)}
                        aria-label={`View image ${index + 1}`}
                        aria-pressed={selectedImage === index}
                        className={`h-20 w-20 overflow-hidden rounded-xl border-2 bg-stone-100 ${
                          selectedImage === index
                            ? "border-[#c59a3b] ring-2 ring-[#c59a3b]/30"
                            : "border-stone-200"
                        }`}
                      >
                        {!failedImages.includes(image) ? (
                          <img
                            src={image}
                            alt={`${product.name} ${index + 1}`}
                            onError={() => handleImageError(image)}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <span className="text-2xl">
                            📦
                          </span>
                        )}
                      </button>
                    ))}

                  </div>
                )}

                <p className="text-xs text-stone-500">
                  Click the main image to enlarge.
                </p>

              </div>

              {/* PRODUCT INFORMATION */}

              <div className="flex flex-col justify-center">

                <span className="w-fit rounded-full bg-[#c59a3b]/10 px-4 py-2 text-xs font-bold uppercase text-[#a87d27]">
                  {product.category}
                </span>

                <h1 className="mt-5 text-3xl font-black md:text-4xl">
                  {product.name}
                </h1>

                <p className="mt-5 text-3xl font-black text-[#a87d27]">
                  GH₵{(Number(product.price) || 0).toFixed(2)}
                </p>

                {/* DESCRIPTION */}

                <div className="mt-7 border-t border-stone-200 pt-6">

                  <h2 className="text-lg font-bold">
                    Product Description
                  </h2>

                  <p className="mt-3 whitespace-pre-line text-sm leading-7 text-stone-600">
                    {product.description ||
                      "Discover this product through ShopVeracity."}
                  </p>

                </div>

                {/* MARKETPLACE */}

                <div className="mt-6 rounded-xl bg-stone-100 p-5">

                  <p className="text-xs font-bold uppercase text-stone-500">
                    Available from
                  </p>

                  <p className="mt-2 text-lg font-bold">
                    {product.marketplace || "Online Store"}
                  </p>

                </div>

                {/* VIEW DEAL */}

                <button
                  type="button"
                  onClick={viewDeal}
                  className="mt-7 w-full rounded-xl bg-[#171717] px-6 py-5 font-bold text-white transition hover:bg-[#c59a3b]"
                >
                  View Deal →
                </button>

                {/* SHARE PRODUCT */}

                <button
                  type="button"
                  onClick={shareProduct}
                  className="mt-3 w-full rounded-xl border border-stone-300 px-6 py-4 font-bold transition hover:border-[#c59a3b] hover:text-[#a87d27]"
                >
                  Share Product
                </button>

                {shareMessage && (
                  <p className="mt-3 text-sm text-stone-600">
                    {shareMessage}
                  </p>
                )}

                {error && (
                  <p
                    role="alert"
                    className="mt-3 text-sm text-red-600"
                  >
                    {error}
                  </p>
                )}

                {/* AFFILIATE DISCLOSURE */}

                <p className="mt-5 text-xs leading-6 text-stone-500">
                  ShopVeracity may earn a commission from qualifying
                  purchases made through our affiliate links.
                  Please confirm the current price and availability
                  on the seller&apos;s website.
                </p>

              </div>

            </section>

            {/* RELATED PRODUCTS */}

            {related.length > 0 && (
              <section className="mt-14">

                <h2 className="text-2xl font-black">
                  Related Products
                </h2>

                <p className="mt-2 text-sm text-stone-500">
                  Explore more products in this category.
                </p>

                <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">

                  {related.map((item) => (
                    <Link
                      key={item.id}
                      href={`/products/${item.id}`}
                      className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:shadow-lg"
                    >

                      <div className="flex h-44 items-center justify-center bg-stone-100">

                        {item.image_url || item.image_urls?.[0] ? (
                          <img
                            src={
                              item.image_url ||
                              item.image_urls?.[0] ||
                              ""
                            }
                            alt={item.name}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <span className="text-5xl">
                            📦
                          </span>
                        )}

                      </div>

                      <div className="p-4">

                        <p className="text-xs font-bold uppercase text-[#a87d27]">
                          {item.category}
                        </p>

                        <h3 className="mt-2 font-bold">
                          {item.name}
                        </h3>

                        <p className="mt-2 font-black text-[#a87d27]">
                          GH₵{(Number(item.price) || 0).toFixed(2)}
                        </p>

                        <span className="mt-3 block text-sm font-bold">
                          View Details →
                        </span>

                      </div>

                    </Link>
                  ))}

                </div>

              </section>
            )}

          </>
        )}

      </div>

      {/* ENLARGED IMAGE PREVIEW */}

      {zoomOpen && product && images[selectedImage] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged product image"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-5"
          onClick={() => setZoomOpen(false)}
        >

          <button
            type="button"
            autoFocus
            onClick={() => setZoomOpen(false)}
            aria-label="Close image preview"
            className="absolute right-5 top-5 rounded-full bg-white px-4 py-2 font-bold text-black"
          >
            ✕
          </button>

          <img
            src={images[selectedImage]}
            alt={product.name}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[80vh] max-w-full object-contain"
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  previousImage();
                }}
                className="absolute left-4 rounded-full bg-white px-4 py-3 font-bold"
                aria-label="Previous image"
              >
                ‹
              </button>

              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  nextImage();
                }}
                className="absolute right-4 rounded-full bg-white px-4 py-3 font-bold"
                aria-label="Next image"
              >
                ›
              </button>
            </>
          )}

        </div>
      )}

      {/* FOOTER */}

      <footer className="mt-16 bg-[#171717] px-5 py-10 text-center text-xs text-stone-400">
        © 2026 ShopVeracity. All rights reserved.
      </footer>

    </main>
  );
}

// Suspense boundary for Next.js useParams()

export default function ProductDetails() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#faf9f6]">

          <div className="text-center">

            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-stone-200 border-t-[#c59a3b]" />

            <p className="mt-4 font-semibold text-stone-600">
              Loading product details...
            </p>

          </div>

        </div>
      }
    >
      <ProductDetailsContent />
    </Suspense>
  );
}