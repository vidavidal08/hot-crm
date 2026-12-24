import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { socialMediaService } from "../../../services/socialMediaService";

const FORMAT_LABELS = {
  texto: "Texto plano",
  imagenes: "Imágenes",
  video: "Video",
  reel: "Reel",
};

export default function PostMediaManager({
  post,
  onChange,
  readOnlyPreview = false,
  allowFormatSwitch = true,
}) {
  const formato = (post?.formato || "texto").toLowerCase();
  const mediaUrls = useMemo(() => {
    if (Array.isArray(post?.media_urls) && post.media_urls.length > 0) {
      return post.media_urls.filter(Boolean);
    }
    return post?.media_url ? [post.media_url] : [];
  }, [post?.media_urls, post?.media_url]);

  const localFiles = useMemo(
    () => (Array.isArray(post?.localFiles) ? post.localFiles : []),
    [post?.localFiles]
  );

  const localObjectUrls = useMemo(
    () => localFiles.map((f) => URL.createObjectURL(f)),
    [localFiles]
  );

  useEffect(() => {
    return () => {
      localObjectUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [localObjectUrls]);

  const [showUnsplash, setShowUnsplash] = useState(false);
  const [unsplashQuery, setUnsplashQuery] = useState(post?.idea_visual || "");
  const [unsplashOrientation, setUnsplashOrientation] = useState("squarish");
  const [unsplashLoading, setUnsplashLoading] = useState(false);
  const [unsplashResults, setUnsplashResults] = useState([]);

  const previewImages = localObjectUrls.length > 0 ? localObjectUrls : mediaUrls;
  const targetImageCount = Math.max(1, Math.min(10, Number(post?.cantidad_imagenes) || 1));

  const handleUnsplashSearch = async (e) => {
    if (e) e.preventDefault();
    const q = unsplashQuery.trim();
    if (!q) {
      toast.info("Escribe una palabra clave para buscar en Unsplash (ej. coffee shop).");
      return;
    }
    setUnsplashLoading(true);
    try {
      const data = await socialMediaService.searchUnsplashPhotos({
        query: q,
        count: 9,
        orientation: unsplashOrientation,
      });
      setUnsplashResults(Array.isArray(data?.results) ? data.results : []);
      if (!data?.results?.length) {
        toast.info("No se encontraron fotos para esa búsqueda. Prueba en inglés.");
      }
    } catch (err) {
      const status = err?.response?.status;
      if (status === 429) {
        toast.error(
          err?.response?.data?.message ||
            "Se alcanzó el límite de consultas por hora de Unsplash (50/hora). Intenta más tarde."
        );
      } else {
        toast.error(err?.response?.data?.message || "No se pudo consultar Unsplash.");
      }
    } finally {
      setUnsplashLoading(false);
    }
  };

  const handleSelectUnsplashPhoto = (photo) => {
    const url =
      unsplashOrientation === "portrait"
        ? photo.social_urls?.portrait
        : unsplashOrientation === "landscape"
          ? photo.social_urls?.landscape
          : photo.social_urls?.square || photo.urls?.regular;
    if (!url) return;

    const current = [...mediaUrls];
    if (current.includes(url)) {
      const next = current.filter((u) => u !== url);
      onChange({
        origen_media: "unsplash",
        localFiles: [],
        media_urls: next,
        media_url: next[0] || null,
      });
      return;
    }

    let next;
    if (targetImageCount === 1) {
      next = [url];
    } else if (current.length < targetImageCount) {
      next = [...current, url];
    } else {
      next = [...current.slice(1), url];
    }

    onChange({
      origen_media: "unsplash",
      localFiles: [],
      media_urls: next,
      media_url: next[0] || null,
      cantidad_imagenes: Math.max(targetImageCount, next.length),
    });
  };

  const handleRemoveImageAt = (idx) => {
    if (localFiles.length > 0) {
      const nextFiles = localFiles.filter((_, i) => i !== idx);
      onChange({ localFiles: nextFiles });
      return;
    }
    const nextUrls = mediaUrls.filter((_, i) => i !== idx);
    onChange({
      media_urls: nextUrls,
      media_url: nextUrls[0] || null,
    });
  };

  const handleLocalImagesChange = (e) => {
    const picked = Array.from(e.target.files || []).slice(0, 10);
    if (!picked.length) return;
    onChange({
      formato: "imagenes",
      origen_media: "upload",
      localFiles: picked,
      cantidad_imagenes: picked.length,
    });
    e.target.value = "";
  };

  const handleLocalVideoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onChange({
      origen_media: "upload",
      localFiles: [file],
      media_url: null,
      media_urls: [],
    });
    e.target.value = "";
  };

  const renderFacebookMediaPreview = () => {
    if (formato === "texto") return null;

    if (formato === "imagenes") {
      if (previewImages.length === 0) {
        return (
          <div className="rounded border border-secondary-subtle p-3 bg-body-tertiary text-center small text-secondary mb-2">
            <i className="bi bi-images me-1 text-warning"></i>
            Sin imágenes adjuntas todavía ({targetImageCount}{" "}
            {targetImageCount === 1 ? "imagen" : "imágenes / carrusel"}).
          </div>
        );
      }

      if (previewImages.length === 1) {
        return (
          <div className="rounded overflow-hidden border border-secondary-subtle mb-2">
            <img
              src={previewImages[0]}
              alt="Vista previa"
              className="w-100 d-block"
              style={{ maxHeight: 360, objectFit: "cover" }}
            />
          </div>
        );
      }

      const shown = previewImages.slice(0, 4);
      const extra = previewImages.length - 4;
      return (
        <div className="mb-2">
          <div className="row g-1 rounded overflow-hidden">
            {shown.map((src, idx) => (
              <div
                key={`${src}-${idx}`}
                className={shown.length === 3 && idx === 0 ? "col-12" : "col-6"}
                style={{ position: "relative" }}
              >
                <img
                  src={src}
                  alt={`Imagen ${idx + 1}`}
                  className="w-100 d-block rounded-1"
                  style={{ height: 170, objectFit: "cover" }}
                />
                {idx === 3 && extra > 0 && (
                  <div
                    className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center fw-bold text-white fs-4"
                    style={{ background: "rgba(0,0,0,0.55)" }}
                  >
                    +{extra}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="small text-secondary mt-1">
            <i className="bi bi-collection me-1 text-warning"></i>
            Publicación multi-foto / carrusel ({previewImages.length} imágenes)
          </div>
        </div>
      );
    }

    // Video o Reel
    const videoSrc = localObjectUrls[0] || post?.media_url || "";
    if (!videoSrc) {
      return (
        <div className="rounded border border-secondary-subtle p-3 bg-body-tertiary text-center small text-secondary mb-2">
          <i className="bi bi-camera-video me-1 text-warning"></i>
          Sin video adjunto ({FORMAT_LABELS[formato] || "Video"}).
        </div>
      );
    }

    return (
      <div className="rounded overflow-hidden border border-secondary-subtle mb-2 bg-black">
        <video
          src={videoSrc}
          controls
          className="w-100 d-block"
          style={{ maxHeight: 340 }}
        />
      </div>
    );
  };

  if (readOnlyPreview) {
    return renderFacebookMediaPreview();
  }

  return (
    <div className="rounded-3 border border-secondary-subtle p-3 mb-3 bg-body-tertiary">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
        <div className="small fw-semibold d-flex align-items-center gap-2">
          <i className="bi bi-collection-play text-warning"></i>
          <span>Multimedia ({FORMAT_LABELS[formato] || "Texto plano"})</span>
          {formato === "imagenes" && targetImageCount > 1 && (
            <span className="badge bg-info text-dark">Carrusel / Multi-foto</span>
          )}
        </div>

        {allowFormatSwitch && (
          <div className="d-flex align-items-center gap-2">
            <select
              className="form-select form-select-sm"
              style={{ width: "auto" }}
              value={formato}
              onChange={(e) => {
                const nextFormato = e.target.value;
                onChange({
                  formato: nextFormato,
                  cantidad_imagenes:
                    nextFormato === "imagenes" ? Math.max(1, targetImageCount) : 0,
                  origen_media:
                    nextFormato === "texto"
                      ? null
                      : nextFormato === "imagenes"
                        ? "unsplash"
                        : "upload",
                  localFiles: [],
                  ...(nextFormato === "texto" ? { media_url: null, media_urls: [] } : {}),
                });
              }}
            >
              <option value="texto">Texto plano</option>
              <option value="imagenes">Imágenes</option>
              <option value="video">Video</option>
              <option value="reel">Reel</option>
            </select>

            {formato === "imagenes" && (
              <input
                type="number"
                min={1}
                max={10}
                className="form-control form-control-sm"
                style={{ width: 70 }}
                title="Cantidad de imágenes"
                value={targetImageCount}
                onChange={(e) =>
                  onChange({
                    cantidad_imagenes: Math.max(1, Math.min(10, Number(e.target.value) || 1)),
                  })
                }
              />
            )}
          </div>
        )}
      </div>

      {formato === "texto" && (
        <div className="small text-secondary">
          Publicación solo texto (sin imagen ni video adjunto).
        </div>
      )}

      {formato === "imagenes" && (
        <>
          <div className="d-flex flex-wrap gap-2 mb-2">
            <button
              type="button"
              className={`btn btn-sm ${showUnsplash ? "btn-warning" : "btn-outline-warning"}`}
              onClick={() => setShowUnsplash((v) => !v)}
            >
              <i className="bi bi-search me-1"></i>
              {showUnsplash ? "Ocultar Unsplash" : "Buscar en Unsplash"}
            </button>

            <label className="btn btn-sm btn-outline-secondary mb-0">
              <i className="bi bi-upload me-1"></i>
              Subir desde PC
              <input
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={handleLocalImagesChange}
              />
            </label>

            {previewImages.length > 0 && (
              <button
                type="button"
                className="btn btn-sm btn-outline-danger ms-auto"
                onClick={() =>
                  onChange({ localFiles: [], media_urls: [], media_url: null })
                }
              >
                Limpiar fotos
              </button>
            )}
          </div>

          {previewImages.length > 0 && (
            <div className="d-flex flex-wrap gap-2 mb-2">
              {previewImages.map((src, idx) => (
                <div
                  key={`${src}-${idx}`}
                  className="position-relative border border-secondary-subtle rounded overflow-hidden"
                  style={{ width: 88, height: 88 }}
                >
                  <img
                    src={src}
                    alt={`Seleccionada ${idx + 1}`}
                    className="w-100 h-100"
                    style={{ objectFit: "cover" }}
                  />
                  <button
                    type="button"
                    className="btn btn-sm btn-danger position-absolute top-0 end-0 p-0 d-flex align-items-center justify-content-center"
                    style={{ width: 22, height: 22, fontSize: "0.7rem" }}
                    onClick={() => handleRemoveImageAt(idx)}
                    title="Quitar imagen"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {showUnsplash && (
            <div className="border border-secondary-subtle rounded p-2 bg-body mt-2">
              <div className="d-flex flex-wrap gap-2 mb-2">
                <input
                  type="text"
                  className="form-control form-control-sm flex-grow-1"
                  placeholder="Buscar fotos en inglés (ej. dental clinic, coffee shop)..."
                  value={unsplashQuery}
                  onChange={(e) => setUnsplashQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleUnsplashSearch();
                    }
                  }}
                />
                <select
                  className="form-select form-select-sm"
                  style={{ width: 130 }}
                  value={unsplashOrientation}
                  onChange={(e) => setUnsplashOrientation(e.target.value)}
                >
                  <option value="squarish">Cuadrada (1:1)</option>
                  <option value="portrait">Vertical (4:5)</option>
                  <option value="landscape">Horizontal</option>
                </select>
                <button
                  type="button"
                  className="btn btn-sm btn-warning"
                  disabled={unsplashLoading}
                  onClick={handleUnsplashSearch}
                >
                  {unsplashLoading ? "Buscando..." : "Buscar"}
                </button>
              </div>

              {unsplashResults.length > 0 && (
                <div className="row g-2">
                  {unsplashResults.map((photo) => {
                    const thumb = photo.urls?.small || photo.urls?.thumb;
                    const candidate =
                      unsplashOrientation === "portrait"
                        ? photo.social_urls?.portrait
                        : unsplashOrientation === "landscape"
                          ? photo.social_urls?.landscape
                          : photo.social_urls?.square;
                    const isSelected = mediaUrls.includes(candidate);

                    return (
                      <div key={photo.id} className="col-4 col-sm-3 col-md-2">
                        <div
                          role="button"
                          onClick={() => handleSelectUnsplashPhoto(photo)}
                          className={`rounded overflow-hidden border position-relative ${
                            isSelected ? "border-warning border-2" : "border-secondary-subtle"
                          }`}
                          style={{ height: 76, cursor: "pointer" }}
                          title={`Foto de ${photo.photographer?.name || "Unsplash"}`}
                        >
                          <img
                            src={thumb}
                            alt={photo.alt_description || "Unsplash"}
                            className="w-100 h-100"
                            style={{ objectFit: "cover" }}
                          />
                          {isSelected && (
                            <span
                              className="badge bg-warning text-dark position-absolute top-0 end-0 m-1"
                              style={{ fontSize: "0.65rem" }}
                            >
                              ✓
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {(formato === "video" || formato === "reel") && (
        <div className="d-flex flex-column gap-2">
          <div className="d-flex flex-wrap gap-2 align-items-center">
            <label className="btn btn-sm btn-outline-warning mb-0">
              <i className="bi bi-upload me-1"></i>
              Subir video desde PC
              <input
                type="file"
                accept="video/*"
                hidden
                onChange={handleLocalVideoChange}
              />
            </label>
            <span className="small text-secondary">o pega una URL de video:</span>
          </div>

          <input
            type="url"
            className="form-control form-control-sm"
            placeholder="https://ejemplo.com/mi-video.mp4"
            value={localFiles.length > 0 ? "" : post?.media_url || ""}
            onChange={(e) =>
              onChange({
                origen_media: "url",
                localFiles: [],
                media_url: e.target.value,
                media_urls: e.target.value ? [e.target.value] : [],
              })
            }
          />

          {localFiles[0] && (
            <div className="small text-success">
              <i className="bi bi-file-earmark-play me-1"></i>
              Archivo listo: <strong>{localFiles[0].name}</strong>
            </div>
          )}

          {renderFacebookMediaPreview()}
        </div>
      )}
    </div>
  );
}
