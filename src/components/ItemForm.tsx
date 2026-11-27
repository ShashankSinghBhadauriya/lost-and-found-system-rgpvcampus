import React, { useRef, useState } from 'react';
import { Upload, X, Loader2 } from 'lucide-react';
import {
  CAMPUS_LOCATIONS,
  DEMO_SAMPLE_PHOTOS,
  ITEM_CATEGORIES,
  MAX_IMAGE_SIZE_BYTES,
  type CampusLocation,
  type ItemCategory,
  type ItemType,
} from '../lib/constants';
import { itemCreateSchema } from '../lib/validation';
import { apiFetch, ApiError } from '../lib/api';

export interface ItemFormValues {
  title: string;
  category: ItemCategory;
  description: string;
  brand: string;
  color: string;
  location: CampusLocation;
  date: string;
  imageUrl: string | null;
  additionalInfo: string;
}

interface ItemFormProps {
  type: ItemType;
  mode: 'create' | 'edit';
  initialValues?: Partial<ItemFormValues>;
  onSubmit: (values: ItemFormValues & { type: ItemType }) => Promise<void>;
  submitting: boolean;
}

export function ItemForm({
  type,
  mode,
  initialValues,
  onSubmit,
  submitting,
}: ItemFormProps) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [category, setCategory] = useState<ItemCategory>(
    initialValues?.category ?? 'Electronics'
  );
  const [description, setDescription] = useState(initialValues?.description ?? '');
  const [brand, setBrand] = useState(initialValues?.brand ?? '');
  const [color, setColor] = useState(initialValues?.color ?? '');
  const [location, setLocation] = useState<CampusLocation>(
    initialValues?.location ?? 'Library'
  );
  const [date, setDate] = useState(
    initialValues?.date ? initialValues.date.slice(0, 10) : todayStr
  );
  const [imageUrl, setImageUrl] = useState<string | null>(
    initialValues?.imageUrl ?? null
  );
  const [additionalInfo, setAdditionalInfo] = useState(
    initialValues?.additionalInfo ?? ''
  );

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setUploadError('Only JPEG, PNG, or WebP images are allowed.');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setUploadError('Image must be 5 MB or smaller.');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const result = await apiFetch<{ url: string }>('/api/uploads', {
        method: 'POST',
        body: formData,
      });
      setImageUrl(result.url);
    } catch (err) {
      setUploadError(
        err instanceof ApiError ? err.message : 'Failed to upload image.'
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const payload = {
      title,
      category,
      description,
      brand,
      color,
      location,
      date,
      type,
      imageUrl,
      additionalInfo,
    };

    const parsed = itemCreateSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      setFormError('Please correct the highlighted fields below.');
      return;
    }

    try {
      await onSubmit(payload);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
        setFormError(err.message);
      } else {
        setFormError('Could not save your report. Please try again.');
      }
    }
  };

  const isLost = type === 'LOST';

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {formError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {formError}
        </div>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="item-title" className="block text-sm font-medium text-slate-900">
            Item Name <span className="text-red-700">*</span>
          </label>
          <input
            id="item-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              isLost
                ? 'e.g., Black Leather Wallet, Dell Laptop Charger'
                : 'e.g., Blue Hydro Flask Water Bottle, Casio Calculator'
            }
            className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/15"
            required
          />
          {fieldErrors.title && (
            <p className="mt-1 text-xs text-red-700">{fieldErrors.title}</p>
          )}
        </div>

        <div>
          <label htmlFor="item-category" className="block text-sm font-medium text-slate-900">
            Category <span className="text-red-700">*</span>
          </label>
          <select
            id="item-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as ItemCategory)}
            className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/15"
          >
            {ITEM_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {fieldErrors.category && (
            <p className="mt-1 text-xs text-red-700">{fieldErrors.category}</p>
          )}
        </div>

        <div>
          <label htmlFor="item-location" className="block text-sm font-medium text-slate-900">
            {isLost ? 'Location Lost' : 'Location Found'} <span className="text-red-700">*</span>
          </label>
          <select
            id="item-location"
            value={location}
            onChange={(e) => setLocation(e.target.value as CampusLocation)}
            className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/15"
          >
            {CAMPUS_LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
          {fieldErrors.location && (
            <p className="mt-1 text-xs text-red-700">{fieldErrors.location}</p>
          )}
        </div>

        <div>
          <label htmlFor="item-brand" className="block text-sm font-medium text-slate-900">
            Brand <span className="text-xs font-normal text-slate-500">(optional)</span>
          </label>
          <input
            id="item-brand"
            type="text"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="e.g., Dell, Casio, Wildhorn, Nike"
            className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/15"
          />
          {fieldErrors.brand && (
            <p className="mt-1 text-xs text-red-700">{fieldErrors.brand}</p>
          )}
        </div>

        <div>
          <label htmlFor="item-color" className="block text-sm font-medium text-slate-900">
            Color <span className="text-red-700">*</span>
          </label>
          <input
            id="item-color"
            type="text"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            placeholder="e.g., Black, Cobalt Blue, Silver"
            className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/15"
            required
          />
          {fieldErrors.color && (
            <p className="mt-1 text-xs text-red-700">{fieldErrors.color}</p>
          )}
        </div>

        <div>
          <label htmlFor="item-date" className="block text-sm font-medium text-slate-900">
            {isLost ? 'Date Lost' : 'Date Found'} <span className="text-red-700">*</span>
          </label>
          <input
            id="item-date"
            type="date"
            max={todayStr}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 tabular-nums focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/15"
            required
          />
          {fieldErrors.date && (
            <p className="mt-1 text-xs text-red-700">{fieldErrors.date}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="item-description" className="block text-sm font-medium text-slate-900">
            Detailed Description <span className="text-red-700">*</span>
          </label>
          <textarea
            id="item-description"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              isLost
                ? 'Describe physical appearance, distinguishing scratches, stickers, or approximate time/room where it was last seen.'
                : 'Describe where the item was found and visible external traits. Keep private identifying details confidential for claim verification.'
            }
            className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/15"
            required
          />
          {fieldErrors.description && (
            <p className="mt-1 text-xs text-red-700">{fieldErrors.description}</p>
          )}
        </div>

        {/* Modular Local Image Upload */}
        <div className="sm:col-span-2">
          <span className="block text-sm font-medium text-slate-900">
            Item Photograph{' '}
            <span className="text-xs font-normal text-slate-500">
              (optional · JPEG, PNG, or WebP up to 5 MB)
            </span>
          </span>

          {imageUrl ? (
            <div className="mt-2 flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center">
              <img
                src={imageUrl}
                alt="Uploaded item preview"
                referrerPolicy="no-referrer"
                className="h-28 w-36 rounded-md object-cover border border-slate-200"
              />
              <div className="flex-1 text-sm">
                <p className="font-medium text-slate-900">Image attached</p>
                <p className="mt-0.5 text-xs text-slate-500 break-all">{imageUrl}</p>
                <button
                  type="button"
                  onClick={() => setImageUrl(null)}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:text-red-800 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove photo</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-2 space-y-3">
              <div className="flex items-center justify-between gap-4 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-4 py-5">
                <div className="text-sm text-slate-600">
                  <p className="font-medium text-slate-800">Upload a photo of the item</p>
                  <p className="text-xs text-slate-500">
                    Stored locally on disk — no cloud API key required. Or pick a realistic sample photo below for quick demos.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0">
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Uploading…</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      <span>Choose Image</span>
                    </>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    disabled={uploading}
                    className="sr-only"
                  />
                </label>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-600">
                  Or attach a realistic demo photo:
                </p>
                <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8">
                  {DEMO_SAMPLE_PHOTOS.slice(0, 8).map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => {
                        setImageUrl(sample.url);
                        setUploadError(null);
                      }}
                      title={`Use sample photo: ${sample.label}`}
                      aria-label={`Use sample photo: ${sample.label}`}
                      className="group overflow-hidden rounded-md border border-slate-200 bg-white text-left hover:border-blue-800 focus-visible:outline-2 focus-visible:outline-blue-800 cursor-pointer"
                    >
                      <img
                        src={sample.url}
                        alt={sample.label}
                        referrerPolicy="no-referrer"
                        className="aspect-[4/3] w-full object-cover transition-transform group-hover:scale-105"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          {uploadError && (
            <p className="mt-1.5 text-xs text-red-700">{uploadError}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="item-additional" className="block text-sm font-medium text-slate-900">
            Additional Information{' '}
            <span className="text-xs font-normal text-slate-500">(optional)</span>
          </label>
          <textarea
            id="item-additional"
            rows={2}
            value={additionalInfo}
            onChange={(e) => setAdditionalInfo(e.target.value)}
            placeholder={
              isLost
                ? 'e.g., Best campus hours to coordinate pickup or preferred drop-off desk.'
                : 'e.g., Turned in at Central Library desk or held at Lab Office.'
            }
            className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/15"
          />
          {fieldErrors.additionalInfo && (
            <p className="mt-1 text-xs text-red-700">{fieldErrors.additionalInfo}</p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-5">
        <button
          type="submit"
          disabled={submitting || uploading}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-800 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-60 transition-colors cursor-pointer"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>
            {mode === 'edit'
              ? 'Save Changes'
              : isLost
                ? 'Submit Lost Item Report'
                : 'Submit Found Item Report'}
          </span>
        </button>
      </div>
    </form>
  );
}
