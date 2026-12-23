
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "../../utils/supabase/client";

type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  marketplace: string;
  affiliate_url: string | null;
  image_url: string | null;
  image_urls: string[] | null;
  description: string | null;
  is_active: boolean;
};

export default function AdminPage() {
  const [supabase] = useState(() => createClient());

  const [products, setProducts] = useState<Product[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Electronics");
  const [price, setPrice] = useState("");
  const [marketplace, setMarketplace] = useState("Jumia");
  const [affiliateUrl, setAffiliateUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");

  async function loadProducts() {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Could not load products: " + error.message);
      return;
    }

    setProducts((data ?? []) as Product[]);
  }

  async function verifyAdmin(userId: string) {
    const { data, error } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();

    return !error && Boolean(data);
  }

  useEffect(() => {
    let active = true;

    async function checkSession() {
      const { data } = await supabase.auth.getSession();
      const session = data.session;

      if (!session) {
        if (active) setChecking(false);
        return;
      }

      const allowed = await verifyAdmin(session.user.id);

      if (!active) return;

      if (allowed) {
        setLoggedIn(true);
        await loadProducts();
      } else {
        await supabase.auth.signOut();
        setMessage("This account does not have administrator permission.");
      }

      if (active) setChecking(false);
    }

    checkSession();

    return () => {
      active = false;
    };
  }, [supabase]);

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      setMessage(error?.message ?? "Login failed.");
      setLoading(false);
      return;
    }

    const allowed = await verifyAdmin(data.user.id);

    if (!allowed) {
      await supabase.auth.signOut();
      setMessage("This account is not registered as an administrator.");
      setLoading(false);
      return;
    }

    setLoggedIn(true);
    setPassword("");
    await loadProducts();
    setMessage("Welcome to your administrator dashboard.");
    setLoading(false);
  }

  function resetForm() {
    setName("");
    setCategory("Electronics");
    setPrice("");
    setMarketplace("Jumia");
    setAffiliateUrl("");
    setImageUrl("");
    setImageFiles([]);
    setDescription("");
    setEditingId(null);
  }

  function editProduct(product: Product) {
    setEditingId(product.id);
    setName(product.name);
    setCategory(product.category);
    setPrice(String(product.price));
    setMarketplace(product.marketplace);
    setAffiliateUrl(product.affiliate_url || "");

    const savedImages =
      product.image_urls?.length
        ? product.image_urls
        : product.image_url
          ? [product.image_url]
          : [];

    setImageUrl(savedImages.join("\n"));
    setImageFiles([]);
    setDescription(product.description || "");
    setMessage("You are editing: " + product.name);

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function uploadImages(productId: number) {
    const uploadedUrls: string[] = [];

    for (const file of imageFiles) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const filePath = `${productId}/${Date.now()}-${crypto.randomUUID()}-${safeName}`;

      const { error } = await supabase.storage
        .from("product-images")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });

      if (error) {
        throw new Error(`Could not upload ${file.name}: ${error.message}`);
      }

      const { data } = supabase.storage
        .from("product-images")
        .getPublicUrl(filePath);

      uploadedUrls.push(data.publicUrl);
    }

    return uploadedUrls;
  }

  async function saveProduct(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!name.trim() || !price || Number(price) <= 0) {
      setMessage("Please enter a product name and a valid price.");
      return;
    }

    const manualUrls = imageUrl
      .split(/\r?\n/)
      .map((url) => url.trim())
      .filter(Boolean);

    const invalidUrl = manualUrls.find((url) => {
      try {
        const parsed = new URL(url);
        return parsed.protocol !== "https:" && parsed.protocol !== "http:";
      } catch {
        return true;
      }
    });

    if (invalidUrl) {
      setMessage("Please enter valid image URLs, one per line.");
      return;
    }

    for (const file of imageFiles) {
      if (!file.type.startsWith("image/")) {
        setMessage("Please select image files only.");
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        setMessage(`${file.name} is larger than 5 MB. Please choose a smaller image.`);
        return;
      }
    }

    setLoading(true);
    setMessage("");

    const productData = {
      name: name.trim(),
      category,
      price: Number(price),
      marketplace,
      affiliate_url: affiliateUrl.trim() || null,
      description: description.trim() || null,
    };

    try {
      let productId = editingId;

      if (editingId) {
        const { error } = await supabase
          .from("products")
          .update(productData)
          .eq("id", editingId);

        if (error) throw new Error(error.message);
      } else {
        const { data, error } = await supabase
          .from("products")
          .insert({
            ...productData,
            is_active: true,
          })
          .select("id")
          .single();

        if (error) throw new Error(error.message);

        productId = data.id;
      }

      if (productId === null) {
        throw new Error("Could not identify the saved product.");
      }

      const uploadedUrls = await uploadImages(productId);

      const allImages = Array.from(
        new Set([...manualUrls, ...uploadedUrls])
      );

      const { error: imageError } = await supabase
        .from("products")
        .update({
          image_urls: allImages,
          image_url: allImages[0] || null,
        })
        .eq("id", productId);

      if (imageError) {
        throw new Error(
          "Product saved, but images could not be linked: " +
            imageError.message
        );
      }

      resetForm();
      await loadProducts();

      setMessage(
        editingId
          ? "Product updated successfully!"
          : "Product added successfully!"
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while saving the product."
      );
    }

    setLoading(false);
  }

  async function deleteProduct(id: number) {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    setLoading(true);
    setMessage("");

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage("Could not delete product: " + error.message);
    } else {
      await loadProducts();
      setMessage("Product deleted successfully.");
    }

    setLoading(false);
  }

  async function logout() {
    await supabase.auth.signOut();
    setLoggedIn(false);
    setProducts([]);
    setMessage("You have signed out.");
  }

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100">
        <p className="font-semibold text-slate-600">
          Checking administrator access...
        </p>
      </main>
    );
  }

  if (!loggedIn) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 px-5">
        <section className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
          <h1 className="text-2xl font-black text-slate-900">
            Shop<span className="text-teal-600">Veracity</span>
          </h1>

          <h2 className="mt-6 text-xl font-bold">Administrator Login</h2>
          <p className="mt-2 text-sm text-slate-500">
            Sign in with your registered administrator account.
          </p>

          <form onSubmit={login} className="mt-6 space-y-4">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-xl border p-3 outline-none focus:border-teal-500"
                placeholder="Your administrator email"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-xl border p-3 outline-none focus:border-teal-500"
                placeholder="Your password"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-teal-600 px-5 py-3 font-bold text-white hover:bg-teal-700 disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          {message && (
            <p role="status" className="mt-4 rounded-lg bg-teal-50 p-3 text-sm text-teal-800">
              {message}
            </p>
          )}

          <a href="/" className="mt-6 block text-center text-sm font-semibold text-teal-700">
            ← Back to website
          </a>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-slate-950 px-6 py-6 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black">
              Shop<span className="text-teal-400">Veracity</span>
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Administrator Dashboard
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href="/"
              className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-bold hover:bg-teal-500"
            >
              View Website →
            </a>

            <button
              onClick={logout}
              className="rounded-lg bg-slate-700 px-4 py-2 text-sm font-bold hover:bg-slate-600"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-10">
        <h2 className="text-3xl font-black">Product Management</h2>
        <p className="mt-2 text-slate-500">
          Manage products stored in your Supabase database.
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Total Products</p>
            <p className="mt-2 text-3xl font-black">{products.length}</p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Marketplaces</p>
            <p className="mt-2 text-3xl font-black">3+</p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">
              Products with Affiliate Links
            </p>
            <p className="mt-2 text-3xl font-black">
              {products.filter((p) => p.affiliate_url?.trim()).length}
            </p>
          </div>
        </div>

        <section className="mt-10 rounded-2xl bg-white p-6 shadow-sm">
          <h3 className="text-xl font-bold">
            {editingId ? "Edit Product" : "Add New Product"}
          </h3>

          <form onSubmit={saveProduct} className="mt-6 grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Product Name
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="For example: Schoolbag"
                className="w-full rounded-xl border p-3 outline-none focus:border-teal-500"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border p-3"
              >
                <option>Electronics</option>
                <option>Fashion</option>
                <option>Home</option>
                <option>Beauty</option>
                <option>Agriculture</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Price (GH₵)
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Enter price"
                className="w-full rounded-xl border p-3 outline-none focus:border-teal-500"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Marketplace
              </label>
              <select
                value={marketplace}
                onChange={(e) => setMarketplace(e.target.value)}
                className="w-full rounded-xl border p-3"
              >
                <option>Jumia</option>
                <option>Amazon</option>
                <option>AliExpress</option>
                <option>Other</option>
              </select>
            </div>

            {/* Multiple image uploads */}
            <div className="md:col-span-2 rounded-xl border border-dashed border-teal-300 bg-teal-50/50 p-5">
              <label className="mb-2 block text-sm font-bold">
                Upload Product Images
              </label>

              <p className="mb-3 text-xs text-slate-500">
                Select two or more images from your computer. Maximum 5 MB per image.
              </p>

              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) =>
                  setImageFiles(Array.from(e.target.files || []))
                }
                className="w-full rounded-lg border bg-white p-3 text-sm"
              />

              {imageFiles.length > 0 && (
                <div className="mt-3">
                  <p className="text-sm font-semibold text-teal-800">
                    {imageFiles.length} image(s) selected
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {imageFiles.map((file, index) => (
                      <div key={`${file.name}-${index}`}>
                        <img
                          src={URL.createObjectURL(file)}
                          alt={file.name}
                          className="h-28 w-full rounded-lg border bg-white object-cover"
                        />
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {file.name}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Multiple image URLs */}
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold">
                Product Image URLs
              </label>

              <textarea
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder={"Paste image URLs here, one URL per line:\nhttps://example.com/image1.jpg\nhttps://example.com/image2.jpg"}
                rows={4}
                className="w-full rounded-xl border p-3 outline-none focus:border-teal-500"
              />

              <p className="mt-1 text-xs text-slate-500">
                You can paste several direct image links. Each link should be on a separate line.
              </p>

              {imageUrl.trim() && (
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {imageUrl
                    .split(/\r?\n/)
                    .map((url) => url.trim())
                    .filter(Boolean)
                    .map((url, index) => (
                      <img
                        key={`${url}-${index}`}
                        src={url}
                        alt={`Product preview ${index + 1}`}
                        className="h-28 w-full rounded-lg border object-cover"
                      />
                    ))}
                </div>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold">
                Product Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe this product"
                rows={3}
                className="w-full rounded-xl border p-3 outline-none focus:border-teal-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold">
                Affiliate Link (optional)
              </label>
              <input
                type="url"
                value={affiliateUrl}
                onChange={(e) => setAffiliateUrl(e.target.value)}
                placeholder="Paste your real affiliate link when available"
                className="w-full rounded-xl border p-3 outline-none focus:border-teal-500"
              />
            </div>

            <div className="flex flex-wrap gap-3 md:col-span-2">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 rounded-xl bg-teal-600 px-6 py-4 font-bold text-white hover:bg-teal-700 disabled:opacity-50"
              >
                {loading
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "+ Add Product"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl bg-slate-200 px-6 py-4 font-bold text-slate-700"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>

          {message && (
            <p role="status" className="mt-4 rounded-lg bg-teal-50 p-3 text-sm text-teal-800">
              {message}
            </p>
          )}
        </section>

        {/* Product list */}
        <section className="mt-10 rounded-2xl bg-white p-6 shadow-sm">
          <h3 className="text-xl font-bold">Product List</h3>

          <div className="mt-5 space-y-4">
            {products.length === 0 && (
              <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
                No products have been added yet.
              </p>
            )}

            {products.map((product) => {
              const images =
                product.image_urls?.length
                  ? product.image_urls
                  : product.image_url
                    ? [product.image_url]
                    : [];

              return (
                <div
                  key={product.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4"
                >
                  <div className="flex items-center gap-4">
                    {images.length > 0 ? (
                      <img
                        src={images[0]}
                        alt={product.name}
                        className="h-16 w-16 rounded-lg border object-cover"
                      />
                    ) : (
                      <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-slate-100 text-2xl">
                        📦
                      </div>
                    )}

                    <div>
                      <h4 className="font-bold">{product.name}</h4>
                      <p className="mt-1 text-sm text-slate-500">
                        {product.category} · GH₵
                        {Number(product.price).toFixed(2)} · {product.marketplace}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {images.length} image(s)
                        {" · "}
                        {product.affiliate_url
                          ? "Affiliate link added"
                          : "Affiliate link not added"}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => editProduct(product)}
                      disabled={loading}
                      className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => deleteProduct(product.id)}
                      disabled={loading}
                      className="rounded-lg bg-red-50 px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-100 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
