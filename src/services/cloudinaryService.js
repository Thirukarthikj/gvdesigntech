// Cloudinary Image Storage Service for GV DesignTech
import { uploadToFirebaseStorage } from './firebase.js';

const CLOUDINARY_STORAGE_KEY = 'gv_cloudinary_config';

// Default credentials provided for GV DesignTech
export const DEFAULT_CLOUDINARY_CONFIG = {
  cloudName: 'tci2igsn',
  apiKey: '474526512345773',
  apiSecret: 'IlRGfEZ7GLmR0kF2mnGbFN-W3Z0',
  uploadPreset: 'gvdesigntech',
  folder: 'gvdesigntech'
};

/**
 * Retrieves Cloudinary configuration from localStorage, falling back to Vite environment variables or defaults.
 */
export function getCloudinaryConfig() {
  let saved = {};
  try {
    const raw = localStorage.getItem(CLOUDINARY_STORAGE_KEY);
    if (raw) saved = JSON.parse(raw);
  } catch (err) {
    console.warn('Could not read saved Cloudinary config', err);
  }

  return {
    cloudName: saved.cloudName || import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || DEFAULT_CLOUDINARY_CONFIG.cloudName,
    apiKey: saved.apiKey || import.meta.env.VITE_CLOUDINARY_API_KEY || DEFAULT_CLOUDINARY_CONFIG.apiKey,
    apiSecret: saved.apiSecret || DEFAULT_CLOUDINARY_CONFIG.apiSecret,
    uploadPreset: saved.uploadPreset || import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || DEFAULT_CLOUDINARY_CONFIG.uploadPreset,
    folder: saved.folder || import.meta.env.VITE_CLOUDINARY_FOLDER || DEFAULT_CLOUDINARY_CONFIG.folder
  };
}

/**
 * Saves Cloudinary configuration into localStorage for dynamic runtime updates.
 */
export function saveCloudinaryConfig(config) {
  try {
    localStorage.setItem(CLOUDINARY_STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent('gv_cloudinary_updated', { detail: config }));
    return true;
  } catch (err) {
    console.error('Failed to save Cloudinary config', err);
    return false;
  }
}

/**
 * Computes SHA-1 hash for signed upload using native browser SubtleCrypto
 */
async function computeSha1(message) {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-1', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export function appendImageVersion(url, version = Date.now()) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed;
  // Cloudinary URLs already carry an immutable /v<digits>/ version path segment
  if (/res\.cloudinary\.com\/[^/]+\/image\/upload\/v\d+\//i.test(trimmed)) {
    return trimmed;
  }
  try {
    const base = typeof window !== 'undefined' ? window.location.origin : 'https://localhost';
    const parsed = new URL(trimmed, base);
    parsed.searchParams.set('v', String(version));
    return trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? parsed.toString()
      : `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    const clean = trimmed.replace(/([?&])v=[^&]+(&|$)/, (_, sep, trail) => (trail ? sep : '')).replace(/[?&]$/, '');
    return `${clean}${clean.includes('?') ? '&' : '?'}v=${version}`;
  }
}

/**
 * Uploads an image file to Cloudinary (unsigned or signed) with automatic fallback to
 * permanent MongoDB image storage (`/api/upload-image`) and Firebase Cloud Storage.
 * Never returns temporary `blob:` URLs, and when `options.requirePermanent` is true,
 * never falls back to raw base64 DataURLs if all permanent storage backends fail.
 *
 * @param {File|Blob|string} file - Image file or data URL
 * @param {Object} options - Optional parameters (e.g. folder, tags, onProgress, requirePermanent)
 * @returns {Promise<{ success?: boolean, url: string, isCloudinary: boolean, isServerStored?: boolean, isFirebase?: boolean, publicId?: string, error?: string, needsConfig?: boolean }>}
 */
export async function uploadImageToCloudinary(file, options = {}) {
  const config = getCloudinaryConfig();
  const reportProgress = typeof options.onProgress === 'function' ? options.onProgress : () => {};
  const targetFolder = options.folder || config.folder || 'gvdesigntech';
  const targetFilename = (typeof file === 'object' && file?.name) ? file.name : 'course-image.jpg';
  const targetMime = (typeof file === 'object' && file?.type) ? file.type : 'image/jpeg';

  reportProgress(10);

  if (config.cloudName) {
    // Strategy A: Unsigned Upload Preset (Direct from browser without exposing secrets)
    if (config.uploadPreset) {
      try {
        reportProgress(25);
        const endpoint = `https://api.cloudinary.com/v1_1/${config.cloudName.trim()}/image/upload`;
        const formData = new FormData();
        formData.append('file', file);
        formData.append('upload_preset', config.uploadPreset.trim());
        if (targetFolder) formData.append('folder', targetFolder);

        const response = await fetch(endpoint, {
          method: 'POST',
          body: formData
        });

        if (response.ok) {
          const data = await response.json();
          const finalUrl = data.secure_url || data.url;
          if (finalUrl) {
            reportProgress(100);
            return {
              success: true,
              url: finalUrl,
              isCloudinary: true,
              publicId: data.public_id,
              format: data.format,
              bytes: data.bytes
            };
          }
        }
      } catch (err) {
        console.warn('Unsigned preset upload attempt:', err.message);
      }
    }

    // Strategy B: Signed Upload (Using API Key and SHA-1 Signature)
    if (config.apiKey && config.apiSecret) {
      try {
        reportProgress(40);
        const timestamp = Math.round(Date.now() / 1000);
        const params = {
          folder: targetFolder,
          timestamp: timestamp.toString()
        };
        const sortedKeys = Object.keys(params).sort();
        const stringToSign = sortedKeys.map(k => `${k}=${params[k]}`).join('&') + config.apiSecret.trim();
        const signature = await computeSha1(stringToSign);

        const endpoint = `https://api.cloudinary.com/v1_1/${config.cloudName.trim()}/image/upload`;
        const formData = new FormData();
        formData.append('file', file);
        formData.append('api_key', config.apiKey.trim());
        formData.append('timestamp', timestamp.toString());
        formData.append('folder', targetFolder);
        formData.append('signature', signature);

        const response = await fetch(endpoint, {
          method: 'POST',
          body: formData
        });

        if (response.ok) {
          const data = await response.json();
          const finalUrl = data.secure_url || data.url;
          if (finalUrl) {
            reportProgress(100);
            return {
              success: true,
              url: finalUrl,
              isCloudinary: true,
              publicId: data.public_id,
              format: data.format,
              bytes: data.bytes
            };
          }
        }
      } catch (err) {
        console.warn('Signed upload attempt:', err.message);
      }
    }
  }

  // Strategy C: Permanent MongoDB Image Hosting (`/api/upload-image` -> `/api/images/:filename?v=...`)
  let compressedDataUrl = '';
  try {
    reportProgress(60);
    compressedDataUrl = await compressImageFile(file);
    if (compressedDataUrl) {
      const serverRes = await fetch('/api/upload-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: compressedDataUrl,
          filename: targetFilename,
          mimeType: compressedDataUrl.startsWith('data:image/png') ? 'image/png' : targetMime,
          folder: targetFolder
        })
      });
      if (serverRes.ok) {
        const json = await serverRes.json();
        if (json?.success && json?.url) {
          reportProgress(100);
          return {
            success: true,
            url: json.url,
            isCloudinary: false,
            isServerStored: true,
            filename: json.filename
          };
        }
      }
    }
  } catch (err) {
    console.warn('Server permanent image upload fallback error:', err.message);
  }

  // Strategy D: Firebase Cloud Storage Fallback (bounded timeout so slow/offline networks never hang UI)
  if (typeof file === 'object' && file instanceof Blob) {
    let fbTimer = null;
    try {
      reportProgress(80);
      const fbRes = await Promise.race([
        uploadToFirebaseStorage(file, targetFolder || 'courses'),
        new Promise((_, reject) => {
          fbTimer = setTimeout(() => reject(new Error('Firebase Storage upload timed out')), 6000);
        })
      ]);
      if (fbRes?.url) {
        reportProgress(100);
        return {
          success: true,
          url: fbRes.url,
          isCloudinary: false,
          isFirebase: true,
          path: fbRes.path
        };
      }
    } catch (err) {
      console.warn('Firebase Storage image upload fallback error:', err.message);
    } finally {
      if (fbTimer) clearTimeout(fbTimer);
    }
  }

  if (options.requirePermanent) {
    return {
      success: false,
      url: '',
      isCloudinary: false,
      error: 'Could not upload image to Cloudinary, backend database, or Firebase Storage. Existing course image was preserved.'
    };
  }

  // Legacy non-strict fallback to local DataURL for non-course callers
  const localUrl = compressedDataUrl || await fileToDataUrl(file);
  return {
    success: Boolean(localUrl),
    url: localUrl,
    isCloudinary: false,
    needsConfig: !config.cloudName
  };
}

/**
 * Tests Cloudinary connection by uploading a real test image and reporting exact status.
 */
export async function testCloudinaryConnection(cloudName, uploadPreset, apiKey, apiSecret) {
  if (!cloudName) {
    return { success: false, message: 'Please provide Cloud Name.' };
  }

  // 1. First test: Unsigned Upload Preset
  if (uploadPreset) {
    try {
      const endpoint = `https://api.cloudinary.com/v1_1/${cloudName.trim()}/image/upload`;
      const formData = new FormData();
      const testPixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAA=';
      formData.append('file', testPixel);
      formData.append('upload_preset', uploadPreset.trim());
      formData.append('folder', 'gvdesigntech');

      const response = await fetch(endpoint, {
        method: 'POST',
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        return {
          success: true,
          url: data.secure_url,
          message: `Cloudinary Unsigned Upload Preset "${uploadPreset}" is active and working perfectly!`
        };
      } else {
        const errJson = await response.json().catch(() => ({}));
        if (errJson.error?.message?.includes('Upload preset not found')) {
          return {
            success: false,
            message: `Cloud Name "${cloudName}" is reachable, but upload preset "${uploadPreset}" was not found. In Cloudinary Console go to Settings > Upload > Add upload preset > set Signing Mode to Unsigned, name it "${uploadPreset}", and save.`
          };
        }
        if (errJson.error?.message?.includes('Upload preset must be whitelisted')) {
          return {
            success: false,
            message: `Upload preset "${uploadPreset}" is currently set to Signed. In Cloudinary Console go to Settings > Upload > edit "${uploadPreset}" and change Signing Mode to "Unsigned".`
          };
        }
      }
    } catch (err) {
      console.warn('Test unsigned preset error:', err);
    }
  }

  // 2. Second test: Signed API Check
  if (apiKey && apiSecret) {
    try {
      const timestamp = Math.round(Date.now() / 1000);
      const params = { folder: 'gvdesigntech', timestamp: timestamp.toString() };
      const sortedKeys = Object.keys(params).sort();
      const stringToSign = sortedKeys.map(k => `${k}=${params[k]}`).join('&') + apiSecret.trim();
      const signature = await computeSha1(stringToSign);

      const endpoint = `https://api.cloudinary.com/v1_1/${cloudName.trim()}/image/upload`;
      const formData = new FormData();
      const testPixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAA=';
      formData.append('file', testPixel);
      formData.append('api_key', apiKey.trim());
      formData.append('timestamp', timestamp.toString());
      formData.append('folder', 'gvdesigntech');
      formData.append('signature', signature);

      const response = await fetch(endpoint, {
        method: 'POST',
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        return {
          success: true,
          url: data.secure_url,
          message: `Cloudinary Signed API connection successful! Images will upload directly to Cloudinary.`
        };
      } else {
        const errJson = await response.json().catch(() => ({}));
        if (errJson.error?.message?.includes('missing permissions')) {
          return {
            success: false,
            message: `API Key is valid, but missing 'create' write permission. Quick Fix: In Cloudinary Console (Settings > Upload), add an Unsigned upload preset named "${uploadPreset || 'gvdesigntech'}" which enables instant direct browser uploads.`
          };
        }
        return {
          success: false,
          message: errJson.error?.message || `Cloudinary returned HTTP status ${response.status}`
        };
      }
    } catch (err) {
      return {
        success: false,
        message: err.message || 'Error communicating with Cloudinary.'
      };
    }
  }

  return {
    success: false,
    message: 'Please provide Cloud Name and Upload Preset to connect.'
  };
}

/**
 * Helper to convert File/Blob/String to optimized base64 DataURL
 * Automatically scales down high-resolution images to max 1280px to prevent localStorage quota issues
 */
export function compressImageFile(file, maxWidth = 1280, maxHeight = 1280, quality = 0.82) {
  return new Promise((resolve) => {
    if (typeof file === 'string') {
      return resolve(file);
    }
    if (!(file instanceof Blob)) {
      return resolve('');
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          if (width / maxWidth > height / maxHeight) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }
        try {
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(dataUrl);
        } catch {
          resolve(e.target.result);
        }
      };
      img.onerror = () => resolve(e.target.result);
      img.src = e.target.result;
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

const fileToDataUrl = compressImageFile;

import { storeVideoInIndexedDB } from '../utils/videoStorage.js';

/**
 * Uploads a video file from mobile or desktop device.
 * Prioritizes Chunked Server Streaming into MongoDB Atlas to bypass Vercel 4.5MB payload limits,
 * caches in IndexedDB for instant zero-lag device playback, and avoids localStorage 5MB quota errors.
 */
export async function uploadVideoToCloudinary(file, options = {}) {
  const config = getCloudinaryConfig();
  const storageKey = options.key || (options.folder?.includes('about') ? 'aboutVideo' : 'demoVideo');

  // 1. Immediately store the raw video File/Blob in IndexedDB for instant local device playback
  try {
    await storeVideoInIndexedDB(storageKey, file);
  } catch (idbErr) {
    console.warn('IndexedDB video cache notice:', idbErr);
  }

  // 2. Unsigned Cloudinary upload if a valid custom preset is configured (not the default unconfigured one)
  if (config.cloudName && config.uploadPreset && config.uploadPreset !== 'gvdesigntech') {
    try {
      const endpoint = `https://api.cloudinary.com/v1_1/${config.cloudName.trim()}/video/upload`;
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', config.uploadPreset.trim());
      formData.append('folder', options.folder || 'gvdesigntech/videos');

      const response = await fetch(endpoint, {
        method: 'POST',
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        return {
          url: data.secure_url || data.url,
          isCloudinary: true,
          publicId: data.public_id,
          format: data.format,
          bytes: data.bytes
        };
      }
    } catch (err) {
      console.warn('Cloudinary video upload attempt:', err.message);
    }
  }

  // 3. Chunked Stream Upload directly to MongoDB Atlas backend
  // Slices large mobile recordings into 1.2MB base64 parts to guarantee Vercel 4.5MB body limit is never exceeded
  try {
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    const cleanBase64 = base64.replace(/^data:[^;]+;base64,/, '');
    const CHUNK_SIZE = 1200000; // ~900KB binary per chunk, comfortably below Vercel's 4.5MB limit
    const totalChunks = Math.ceil(cleanBase64.length / CHUNK_SIZE);
    const uploadId = `upload_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    if (totalChunks > 1) {
      let finalResult = null;
      for (let i = 0; i < totalChunks; i++) {
        const chunkSlice = cleanBase64.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
        const res = await fetch('/api/upload-video-chunk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uploadId,
            filename: file.name,
            mimeType: file.type || 'video/mp4',
            chunkIndex: i,
            totalChunks,
            chunkData: chunkSlice
          })
        });
        if (!res.ok) {
          throw new Error(`Chunk ${i + 1}/${totalChunks} upload failed with status ${res.status}`);
        }
        const json = await res.json();
        if (json.completed && json.url) {
          finalResult = json;
        }
      }
      if (finalResult && finalResult.url) {
        return { url: finalResult.url, isCloudinary: false };
      }
    } else {
      // Single chunk upload for small video files
      const res = await fetch('/api/upload-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: base64,
          filename: file.name,
          mimeType: file.type || 'video/mp4'
        })
      });
      if (res.ok) {
        const json = await res.json();
        if (json.url) return { url: json.url, isCloudinary: false };
      }
    }
  } catch (err) {
    console.warn('Server chunked video upload failed:', err.message);
  }

  // 4. Client-side Blob URL Fallback (Stored in IndexedDB, never bloats localStorage!)
  const blobUrl = URL.createObjectURL(file);
  return { url: blobUrl, isCloudinary: false, isLocalBlob: true };
}

