import React, { useState, useCallback, useRef, useEffect } from 'react';
import ReactCrop, { centerCrop, makeAspectCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { FiUpload, FiTrash2, FiCheck, FiX, FiRotateCw, FiZoomIn, FiZoomOut } from 'react-icons/fi';
import './ImageCropper.css';

// Debounce effect for performance
function useDebounceEffect(fn, waitTime, deps) {
  useEffect(() => {
    const t = setTimeout(() => {
      fn.apply(undefined, deps);
    }, waitTime);

    return () => {
      clearTimeout(t);
    };
  }, deps);
}

const ImageCropper = ({ initialImage, onImageCropped, onImageRemoved, aspectRatio = 1 }) => {
  const [imgSrc, setImgSrc] = useState('');
  const [crop, setCrop] = useState();
  const [completedCrop, setCompletedCrop] = useState();
  const [scale, setScale] = useState(1);
  const [rotate, setRotate] = useState(0);
  const [aspect, setAspect] = useState(aspectRatio);
  const [previewUrl, setPreviewUrl] = useState(initialImage || '');

  const previewCanvasRef = useRef(null);
  const imgRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setImgSrc(initialImage || '');
    setPreviewUrl(initialImage || '');
  }, [initialImage]);

  function onSelectFile(e) {
    if (e.target.files && e.target.files.length > 0) {
      setCrop(undefined);
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        setImgSrc(reader.result?.toString() || '');
        setPreviewUrl(''); // Clear old preview
      });
      reader.readAsDataURL(e.target.files[0]);
      e.target.value = null; // Reset input to allow re-uploading the same file
    }
  }

  function onImageLoad(e) {
    imgRef.current = e.currentTarget;
    const { width, height } = e.currentTarget;
    const crop = centerCrop(
      makeAspectCrop(
        {
          unit: '%',
          width: 90,
        },
        aspect,
        width,
        height,
      ),
      width,
      height,
    );
    setCrop(crop);
    setCompletedCrop(crop);
  }

  const applyCrop = useCallback(() => {
    if (!completedCrop || !imgRef.current) {
      return;
    }
    
    const canvas = document.createElement('canvas');
    const image = imgRef.current;
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;
    
    canvas.width = Math.floor(completedCrop.width * scaleX);
    canvas.height = Math.floor(completedCrop.height * scaleY);
    
    const ctx = canvas.getContext('2d');
    
    ctx.drawImage(
      image,
      completedCrop.x * scaleX,
      completedCrop.y * scaleY,
      completedCrop.width * scaleX,
      completedCrop.height * scaleY,
      0,
      0,
      canvas.width,
      canvas.height,
    );

    canvas.toBlob((blob) => {
      if (!blob) {
        console.error('Canvas is empty');
        return;
      }
      onImageCropped(blob); // Pass the blob directly
      setPreviewUrl(URL.createObjectURL(blob)); // Keep showing preview
      setImgSrc(''); // Hide the cropper UI
    }, 'image/jpeg', 0.95);
  }, [completedCrop, onImageCropped]);

  const handleRemoveImage = () => {
    setImgSrc('');
    setPreviewUrl('');
    onImageRemoved();
    if (fileInputRef.current) {
      fileInputRef.current.value = null;
    }
  };

  return (
    <div className="image-cropper-container">
      <div className="cropper-controls">
        <input
          type="file"
          accept="image/*"
          onChange={onSelectFile}
          ref={fileInputRef}
          style={{ display: 'none' }}
        />
        <button type="button" className="btn btn-secondary" onClick={(e) => {
          e.preventDefault();
          fileInputRef.current.click();
        }}>
          <FiUpload /> {initialImage || imgSrc || previewUrl ? 'Change' : 'Upload'}
        </button>
        {(imgSrc || previewUrl) && (
          <button type="button" className="btn btn-danger" onClick={(e) => {
            e.preventDefault();
            handleRemoveImage();
          }}>
            <FiTrash2 /> Remove
          </button>
        )}
        {imgSrc && (
          <>
            <button type="button" className="btn btn-primary" onClick={(e) => {
              e.preventDefault();
              applyCrop();
            }}>
              <FiCheck /> Save Crop
            </button>
            <button type="button" className="btn btn-secondary" onClick={(e) => {
              e.preventDefault();
              setScale(Math.max(0.1, scale - 0.1));
            }}>
              <FiZoomOut /> Zoom Out
            </button>
            <button type="button" className="btn btn-secondary" onClick={(e) => {
              e.preventDefault();
              setScale(scale + 0.1);
            }}>
              <FiZoomIn /> Zoom In
            </button>
            <span className="zoom-indicator">Zoom: {Math.round(scale * 100)}%</span>
          </>
        )}
      </div>

      {imgSrc ? (
        <div className="cropper-active-area">
          <ReactCrop
            crop={crop}
            onChange={(_, percentCrop) => setCrop(percentCrop)}
            onComplete={(c) => setCompletedCrop(c)}
            aspect={aspect}
            minWidth={100}
            minHeight={100}
          >
            <img
              ref={imgRef}
              alt="Crop me"
              src={imgSrc}
              style={{ transform: `scale(${scale}) rotate(${rotate}deg)` }}
              onLoad={onImageLoad}
            />
          </ReactCrop>
        </div>
      ) : previewUrl ? (
        <div className="cropper-preview-area">
          <img src={previewUrl} alt="Cropped preview" />
        </div>
      ) : (
        <div className="cropper-placeholder" onClick={() => fileInputRef.current.click()}>
          <FiUpload />
          <p>Upload an image</p>
        </div>
      )}
    </div>
  );
};

export default ImageCropper;
