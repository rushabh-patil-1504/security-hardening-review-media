import { useEffect, useRef, useState } from "react";
import api from "../services/api";

const categoryTranslations = {
  Business: "બિઝનેસ",
  Entertainment: "મનોરંજન",
  "Gujarat News": "ગુજરાત",
  Politics: "રાજકારણ",
  Sports: "રમતગમત",
  Technology: "ટેકનોલોજી",
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

function ArticleManagement() {
  const [categories, setCategories] = useState([]);

  const [formData, setFormData] = useState({
    title: "",
    content: "",
    category_id: "",
    image_url: "",
    status: "draft",
  });

  const [loading, setLoading] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoryError, setCategoryError] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [categoryRetryKey, setCategoryRetryKey] = useState(0);

  // Cloudinary image upload states
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedImageUrl, setUploadedImageUrl] = useState("");

  // Preserve the same key for retries of unchanged data.
  const idempotencyKey = useRef(null);

  // Fetch categories
  useEffect(() => {
    const controller = new AbortController();

    const fetchCategories = async () => {
      setCategoriesLoading(true);
      setCategoryError("");

      try {
        const response = await api.get("/api/categories", {
          signal: controller.signal,
        });

        setCategories(response.data.categories || []);
      } catch (err) {
        if (err.code === "ERR_CANCELED") return;

        console.error("Category loading error:", err);

        setCategoryError(
          err.response?.data?.message ||
            "કેટેગરી લોડ કરવામાં સમસ્યા આવી. ફરી પ્રયાસ કરો."
        );
      } finally {
        if (!controller.signal.aborted) {
          setCategoriesLoading(false);
        }
      }
    };

    fetchCategories();

    return () => {
      controller.abort();
    };
  }, [categoryRetryKey]);

  // Clean up preview URL
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Retry category loading
  const handleCategoryRetry = () => {
    setCategoryRetryKey((previous) => previous + 1);
  };

  // Handle form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    // Changing article data requires a new idempotency key.
    idempotencyKey.current = null;

    // Manual URL and uploaded file are alternative image sources.
    if (name === "image_url") {
      setSelectedImage(null);
      setUploadedImageUrl("");
      setUploadProgress(0);
      setPreviewUrl("");
    }

    setError("");
    setSuccess("");
  };

  // Handle image selection
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setError("");
    setSuccess("");

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError(
        "કૃપા કરીને JPG, PNG અથવા WebP ફોર્મેટની Image પસંદ કરો."
      );
      e.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Image નું કદ 5 MB કરતાં ઓછું હોવું જોઈએ.");
      e.target.value = "";
      return;
    }

    setSelectedImage(file);
    setUploadedImageUrl("");
    setUploadProgress(0);

    // Clear previous image URL
    setFormData((previous) => ({
      ...previous,
      image_url: "",
    }));

    idempotencyKey.current = null;

    // Create local preview
    setPreviewUrl(URL.createObjectURL(file));
  };

  // Upload image to Cloudinary
  const handleImageUpload = async () => {
    if (!selectedImage || uploading) return;

    setError("");
    setSuccess("");
    setUploading(true);
    setUploadProgress(0);

    try {
      // Step 1: Get secure upload signature from backend
      const signatureResponse = await api.post(
        "/api/uploads/signature"
      );

      const {
        cloud_name,
        api_key,
        timestamp,
        folder,
        allowed_formats,
        signature,
      } = signatureResponse.data;

      if (
        !signatureResponse.data.success ||
        !cloud_name ||
        !api_key ||
        !signature
      ) {
        throw new Error("Invalid Cloudinary signature response.");
      }

      // Step 2: Prepare Cloudinary upload data
      const uploadData = new FormData();

      uploadData.append("file", selectedImage);
      uploadData.append("api_key", api_key);
      uploadData.append("timestamp", timestamp);
      uploadData.append("signature", signature);
      uploadData.append("folder", folder);
      uploadData.append("allowed_formats", allowed_formats);

      // Step 3: Upload directly to Cloudinary with progress tracking
      const uploadResponse = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();

        xhr.open(
          "POST",
          `https://api.cloudinary.com/v1_1/${encodeURIComponent(
            cloud_name
          )}/image/upload`
        );

        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const progress = Math.round(
              (event.loaded / event.total) * 100
            );

            setUploadProgress(progress);
          }
        };

        xhr.onload = () => {
          let response;

          try {
            response = JSON.parse(xhr.responseText);
          } catch {
            reject(new Error("Invalid Cloudinary response."));
            return;
          }

          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(response);
          } else {
            reject(
              new Error(
                response.error?.message ||
                  "Cloudinary image upload failed."
              )
            );
          }
        };

        xhr.onerror = () => {
          reject(new Error("Network error during image upload."));
        };

        xhr.onabort = () => {
          reject(new Error("Image upload was cancelled."));
        };

        xhr.send(uploadData);
      });

      // Step 4: Verify returned image URL
      const expectedPrefix =
        `https://res.cloudinary.com/${cloud_name}/image/upload/`;

      if (
        !uploadResponse.secure_url ||
        !uploadResponse.secure_url.startsWith(expectedPrefix)
      ) {
        throw new Error("Invalid Cloudinary image URL.");
      }

      // Step 5: Save Cloudinary URL in article form
      setUploadedImageUrl(uploadResponse.secure_url);

      setFormData((previous) => ({
        ...previous,
        image_url: uploadResponse.secure_url,
      }));

      setUploadProgress(100);

      setSuccess("Image સફળતાપૂર્વક અપલોડ થઈ ગઈ છે.");
    } catch (err) {
      console.error("Cloudinary upload error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Image અપલોડ કરવામાં સમસ્યા આવી. ફરી પ્રયાસ કરો."
      );
    } finally {
      setUploading(false);
    }
  };

  // Submit article
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading || uploading) return;

    setError("");
    setSuccess("");

    const title = formData.title.trim();
    const content = formData.content.trim();

    if (title.length < 5) {
      setError("સમાચારનું શીર્ષક ઓછામાં ઓછા 5 અક્ષરનું હોવું જોઈએ.");
      return;
    }

    if (!content) {
      setError("કૃપા કરીને સમાચારની વિગતો લખો.");
      return;
    }

    if (!formData.category_id) {
      setError("કૃપા કરીને સમાચાર કેટેગરી પસંદ કરો.");
      return;
    }

    if (categories.length === 0) {
      setError("કોઈ કેટેગરી ઉપલબ્ધ નથી. ફરી પ્રયાસ કરો.");
      return;
    }

    if (
      formData.image_url.trim() &&
      !/^https?:\/\//i.test(formData.image_url.trim())
    ) {
      setError("કૃપા કરીને માન્ય HTTP અથવા HTTPS Image URL દાખલ કરો.");
      return;
    }

    // An image selected but not uploaded cannot be submitted.
    if (selectedImage && !uploadedImageUrl) {
      setError("કૃપા કરીને પહેલા Image અપલોડ કરો.");
      return;
    }

    // Keep the same key when retrying unchanged data.
    if (!idempotencyKey.current) {
      idempotencyKey.current = crypto.randomUUID();
    }

    const articleData = {
      title,
      content,
      category_id: Number(formData.category_id),
      image_url: formData.image_url.trim() || null,
      status: formData.status,
    };

    setLoading(true);

    try {
      const response = await api.post(
        "/api/articles",
        articleData,
        {
          headers: {
            "Idempotency-Key": idempotencyKey.current,
          },
        }
      );

      setSuccess(
        response.data.message ||
          "સમાચાર સફળતાપૂર્વક બનાવવામાં આવ્યા."
      );

      setFormData({
        title: "",
        content: "",
        category_id: "",
        image_url: "",
        status: "draft",
      });

      setSelectedImage(null);
      setUploadedImageUrl("");
      setUploadProgress(0);
      setPreviewUrl("");

      // Reset file input
      const fileInput = document.getElementById("article-image");
      if (fileInput) {
        fileInput.value = "";
      }

      // New article requires a new key.
      idempotencyKey.current = null;
    } catch (err) {
      console.error("Article creation error:", err);

      if (err.response?.status === 429) {
        setError("ઘણી બધી વિનંતીઓ થઈ છે. થોડી વાર પછી પ્રયાસ કરો.");
      } else if (err.response) {
        setError(
          err.response.data?.message ||
            "સમાચાર બનાવવામાં સમસ્યા આવી."
        );
      } else {
        setError(
          "સર્વર સાથે કનેક્શન થઈ શક્યું નથી. તમારું ઇન્ટરનેટ તપાસો અને ફરી પ્રયાસ કરો."
        );
      }

      // Preserve the idempotency key and uploaded image URL
      // when retrying unchanged article data.
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="article-management-page">
      <div className="container">

        <div className="management-header">
          <h1>સમાચાર મેનેજમેન્ટ</h1>
          <p>નવા સમાચાર બનાવો અને પ્રકાશિત કરો.</p>
        </div>

        <div className="article-form-card">

          <h2>નવા સમાચાર ઉમેરો</h2>

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          {success && (
            <div className="success-message" role="status">
              {success}
            </div>
          )}

          {/* Category Error */}
          {categoryError && (
            <div className="auth-error" role="alert">
              <p>{categoryError}</p>

              <button
                type="button"
                className="dashboard-btn"
                onClick={handleCategoryRetry}
                disabled={categoriesLoading}
              >
                ફરી પ્રયાસ કરો
              </button>
            </div>
          )}

          {/* Category Loading */}
          {categoriesLoading && (
            <div className="status-message" role="status">
              <span className="loading-spinner"></span>
              <p>કેટેગરી લોડ થઈ રહી છે...</p>
            </div>
          )}

          <form onSubmit={handleSubmit}>

            <fieldset
              disabled={
                loading ||
                categoriesLoading ||
                !!categoryError ||
                uploading
              }
              style={{
                border: "none",
                padding: 0,
                margin: 0,
                minWidth: 0,
              }}
            >

              {/* Title */}
              <div className="form-group">
                <label htmlFor="title">
                  સમાચારનું શીર્ષક *
                </label>

                <input
                  type="text"
                  id="title"
                  name="title"
                  placeholder="સમાચારનું શીર્ષક લખો"
                  value={formData.title}
                  onChange={handleChange}
                  minLength={5}
                  maxLength={255}
                  required
                />
              </div>

              {/* Content */}
              <div className="form-group">
                <label htmlFor="content">
                  સમાચારની વિગતો *
                </label>

                <textarea
                  id="content"
                  name="content"
                  placeholder="સમાચારની સંપૂર્ણ વિગતો લખો..."
                  value={formData.content}
                  onChange={handleChange}
                  maxLength={50000}
                  rows={10}
                  required
                />
              </div>

              {/* Category */}
              <div className="form-group">
                <label htmlFor="category_id">
                  સમાચાર કેટેગરી *
                </label>

                <select
                  id="category_id"
                  name="category_id"
                  value={formData.category_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">
                    કેટેગરી પસંદ કરો
                  </option>

                  {categories.map((category) => (
                    <option
                      key={category.id}
                      value={category.id}
                    >
                      {categoryTranslations[category.name] ||
                        category.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Cloudinary Image Upload */}
              <div className="form-group">
                <label htmlFor="article-image">
                  સમાચારની Image અપલોડ કરો
                </label>

                <input
                  type="file"
                  id="article-image"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                />

                <small>
                  JPG, PNG અથવા WebP | Maximum size: 5 MB
                </small>

                {selectedImage && (
                  <div style={{ marginTop: "12px" }}>
                    <p>
                      Selected: {selectedImage.name}
                    </p>

                    <button
                      type="button"
                      className="dashboard-btn"
                      onClick={handleImageUpload}
                      disabled={uploading || !!uploadedImageUrl}
                    >
                      {uploading
                        ? "Image અપલોડ થઈ રહી છે..."
                        : uploadedImageUrl
                          ? "Image અપલોડ થઈ ગઈ છે"
                          : "Upload Image"}
                    </button>
                  </div>
                )}

                {/* Upload Progress */}
                {uploading && (
                  <div style={{ marginTop: "12px" }}>
                    <progress
                      value={uploadProgress}
                      max="100"
                      style={{ width: "100%" }}
                    />

                    <p>{uploadProgress}% Uploaded</p>
                  </div>
                )}

                {/* Image Preview */}
                {(previewUrl || formData.image_url) && (
                  <div style={{ marginTop: "15px" }}>
                    <p>Image Preview:</p>

                    <img
                      src={formData.image_url || previewUrl}
                      alt="Article preview"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                      style={{
                        width: "100%",
                        maxWidth: "300px",
                        maxHeight: "200px",
                        objectFit: "cover",
                        borderRadius: "8px",
                      }}
                    />

                    {uploadedImageUrl && (
                      <p style={{ color: "green" }}>
                        ✓ Image successfully uploaded to Cloudinary
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Manual Image URL */}
              <div className="form-group">
                <label htmlFor="image_url">
                  અથવા Image URL દાખલ કરો
                </label>

                <input
                  type="url"
                  id="image_url"
                  name="image_url"
                  placeholder="https://example.com/news-image.jpg"
                  value={formData.image_url}
                  onChange={handleChange}
                />
              </div>

              {/* Status */}
              <div className="form-group">
                <label htmlFor="status">
                  સમાચારની સ્થિતિ
                </label>

                <select
                  id="status"
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>

              {/* Submit */}
              <button
                type="submit"
                className="auth-button"
                disabled={
                  loading ||
                  uploading ||
                  categoriesLoading ||
                  !!categoryError ||
                  categories.length === 0
                }
              >
                {loading
                  ? "પ્રોસેસ થઈ રહ્યું છે..."
                  : "સમાચાર સેવ કરો"}
              </button>

            </fieldset>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ArticleManagement;