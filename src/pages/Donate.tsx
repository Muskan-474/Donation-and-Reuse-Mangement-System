import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ImagePlus, Info, Send, ShieldCheck, X, AlertCircle } from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { categories as localCategories, conditionOptions } from '@/data/categories';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { validateImageFile, DONATION_IMAGE_MAX_BYTES } from '@/lib/validation';

const FALLBACK_IMAGE = 'https://images.pexels.com/photos/39525259/pexels-photo-39525259.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

interface DbCategory {
  id: string;
  name: string;
  slug: string;
}

interface FormCategory extends DbCategory {
  subcategories: string[];
}

export function Donate() {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formCategories, setFormCategories] = useState<FormCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [itemName, setItemName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [condition, setCondition] = useState<string>(conditionOptions[2]);
  const [quantity, setQuantity] = useState(1);
  const [pickupArea, setPickupArea] = useState('');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  // Fetch real category UUIDs from the database, merging in local subcategory lists.
  useEffect(() => {
    if (!supabase) {
      setCategoriesLoading(false);
      return;
    }
    (async () => {
      const { data, error } = await supabase
        .from('donation_categories')
        .select('id, name, slug')
        .order('name');
      if (error || !data) {
        setCategoriesLoading(false);
        return;
      }
      const merged: FormCategory[] = (data as DbCategory[]).map((dbCat) => {
        const local = localCategories.find((c) => c.slug === dbCat.slug);
        return { ...dbCat, subcategories: local?.subcategories ?? ['Other'] };
      });
      setFormCategories(merged);
      setCategoriesLoading(false);
    })();
  }, []);

  const selectedCat = formCategories.find((c) => c.id === categoryId);

  const handleFileSelect = (file: File | null) => {
    setUploadError(null);
    if (!file) return;
    const err = validateImageFile(file, DONATION_IMAGE_MAX_BYTES);
    if (err) {
      setUploadError(err);
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setImagePreview(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    handleFileSelect(file);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    handleFileSelect(file);
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setUploadError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (itemName.trim().length < 2) next.itemName = 'Enter an item name.';
    if (!categoryId) next.category = 'Select a category.';
    if (!subcategory) next.subcategory = 'Select a subcategory.';
    if (!condition) next.condition = 'Select a condition.';
    if (quantity < 1) next.quantity = 'Quantity must be at least 1.';
    if (pickupArea.trim().length < 2) next.pickupArea = 'Enter a pickup area.';
    if (description.trim().length < 10) next.description = 'Add a description (at least 10 characters).';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const uploadImage = async (): Promise<string> => {
    if (!imageFile || !supabase || !user) return FALLBACK_IMAGE;
    const ext = imageFile.name.split('.').pop()?.toLowerCase() ?? 'jpg';
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from('donation-images')
      .upload(path, imageFile, { contentType: imageFile.type });
    if (upErr) throw new Error(`Image upload failed: ${upErr.message}`);
    const { data: urlData } = supabase.storage.from('donation-images').getPublicUrl(path);
    return urlData.publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;
    if (!supabase || !user) return;
    setSubmitting(true);
    try {
      const imageUrl = await uploadImage();
      const { data, error: insertErr } = await supabase
        .from('donations')
        .insert({
          donor_id: user.id,
          item_name: itemName.trim(),
          category_id: categoryId,
          subcategory,
          condition,
          description: description.trim(),
          quantity,
          available_quantity: quantity,
          pickup_area: pickupArea.trim(),
          status: 'available',
          image_url: imageUrl,
        })
        .select('id')
        .single();
      if (insertErr) throw new Error(insertErr.message);
      setSubmittedId(data.id);
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to publish donation.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div>
        <PageHeader eyebrow="Donate an Item" title="Listing published" />
        <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-white p-10 text-center shadow-card ring-1 ring-forest-100/60 animate-scale-in">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-mint-100 text-mint-600">
              <Check className="h-7 w-7" />
            </div>
            <h2 className="mt-4 font-display text-2xl font-bold text-charcoal-900">Donation published</h2>
            <p className="mt-2 text-charcoal-600">Your item is now visible to the community.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                onClick={() => {
                  setSubmitted(false);
                  setItemName(''); setCategoryId(''); setSubcategory(''); setPickupArea('');
                  setDescription(''); setImageFile(null); setImagePreview(null); setQuantity(1);
                }}
                className="btn-secondary"
              >
                List another
              </button>
              {submittedId && (
                <Link to={`/donations/${submittedId}`} className="btn-secondary">View listing</Link>
              )}
              <Link to="/browse" className="btn-primary">View in Browse</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Donate an Item"
        title="List something you no longer need"
        subtitle="Share a clear photo and honest description. Someone nearby may be looking for exactly what you have."
      />

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <form onSubmit={handleSubmit} className="space-y-6 rounded-3xl bg-white p-6 shadow-card ring-1 ring-forest-100/60 sm:p-8">
          <div>
            <label className="text-sm font-medium text-charcoal-700">Item name</label>
            <input
              type="text"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              className={`input-field mt-1.5 ${errors.itemName ? 'ring-error-300' : ''}`}
              placeholder="e.g. Class 10 Science Textbook Set"
            />
            {errors.itemName && <p className="mt-1 text-xs text-error-600">{errors.itemName}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-charcoal-700">Category</label>
              <select
                value={categoryId}
                onChange={(e) => { setCategoryId(e.target.value); setSubcategory(''); }}
                disabled={categoriesLoading}
                className={`input-field mt-1.5 ${errors.category ? 'ring-error-300' : ''} disabled:opacity-50`}
              >
                <option value="">{categoriesLoading ? 'Loading categories...' : 'Select a category'}</option>
                {formCategories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              {errors.category && <p className="mt-1 text-xs text-error-600">{errors.category}</p>}
            </div>
            <div>
              <label className="text-sm font-medium text-charcoal-700">Subcategory</label>
              <select
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                disabled={!selectedCat}
                className={`input-field mt-1.5 disabled:opacity-50 ${errors.subcategory ? 'ring-error-300' : ''}`}
              >
                <option value="">Select a subcategory</option>
                {selectedCat?.subcategories.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              {errors.subcategory && <p className="mt-1 text-xs text-error-600">{errors.subcategory}</p>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="text-sm font-medium text-charcoal-700">Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="input-field mt-1.5"
              >
                {conditionOptions.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-charcoal-700">Quantity</label>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className={`input-field mt-1.5 ${errors.quantity ? 'ring-error-300' : ''}`}
              />
              {errors.quantity && <p className="mt-1 text-xs text-error-600">{errors.quantity}</p>}
            </div>
            <div>
              <label className="text-sm font-medium text-charcoal-700">Pickup area</label>
              <input
                type="text"
                required
                value={pickupArea}
                onChange={(e) => setPickupArea(e.target.value)}
                className={`input-field mt-1.5 ${errors.pickupArea ? 'ring-error-300' : ''}`}
                placeholder="e.g. Jayanagar, Bengaluru"
              />
              {errors.pickupArea && <p className="mt-1 text-xs text-error-600">{errors.pickupArea}</p>}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-charcoal-700">Description</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`input-field mt-1.5 ${errors.description ? 'ring-error-300' : ''}`}
              placeholder="Describe the item's condition, age and any details a recipient should know."
            />
            {errors.description && <p className="mt-1 text-xs text-error-600">{errors.description}</p>}
          </div>

          <div>
            <label className="text-sm font-medium text-charcoal-700">Photos</label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onInputChange}
              className="hidden"
            />
            {imagePreview ? (
              <div className="mt-1.5 relative overflow-hidden rounded-2xl ring-1 ring-forest-100">
                <img src={imagePreview} alt="Preview" className="aspect-[4/3] w-full object-cover" />
                <div className="absolute right-3 top-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-full bg-white/95 p-2 text-forest-700 shadow-soft transition hover:bg-white"
                  >
                    <ImagePlus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={removeImage}
                    className="rounded-full bg-white/95 p-2 text-error-600 shadow-soft transition hover:bg-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={`mt-1.5 flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
                  dragging ? 'border-forest-500 bg-forest-50/60' : 'border-forest-200 bg-cream-50/60 hover:border-forest-400 hover:bg-forest-50/40'
                }`}
              >
                <ImagePlus className="h-8 w-8 text-forest-400" />
                <p className="mt-2 text-sm text-charcoal-600">Drag a photo here or click to upload</p>
                <p className="mt-1 text-xs text-charcoal-400">JPG, PNG or WebP, up to 5 MB</p>
              </button>
            )}
            {uploadError && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-error-600">
                <AlertCircle className="h-3.5 w-3.5" /> {uploadError}
              </p>
            )}
          </div>

          <div className="flex items-start gap-2 rounded-2xl bg-mint-50 p-4 text-sm text-mint-800">
            <ShieldCheck className="h-5 w-5 shrink-0" />
            Only safe, reusable items are allowed. Medicines, hazardous materials, weapons, alcohol and
            tobacco are not permitted.
          </div>

          {submitError && (
            <p className="rounded-xl bg-error-50 px-4 py-2.5 text-sm text-error-700">{submitError}</p>
          )}

          <div className="flex items-center justify-between gap-3 pt-2">
            <p className="flex items-center gap-1.5 text-xs text-charcoal-500">
              <Info className="h-4 w-4" /> Your listing appears in Browse once published.
            </p>
            <button type="submit" disabled={submitting || categoriesLoading} className="btn-primary">
              <Send className="h-4 w-4" /> {submitting ? 'Publishing...' : 'Publish donation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
